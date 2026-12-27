package uz.qmgempire.esimda.scan

import android.content.ContentResolver
import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.storage.StorageManager
import android.provider.MediaStore
import java.io.File
import java.security.MessageDigest
import kotlin.coroutines.coroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.isActive
import kotlinx.coroutines.runBlocking
import uz.qmgempire.esimda.core.*
import uz.qmgempire.esimda.data.EsimdaDao
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.Mode
import uz.qmgempire.esimda.data.Scheme

data class ScanRequest(
    val mode: Mode, val kinds: Set<Kind> = setOf(Kind.IMAGE, Kind.VIDEO, Kind.AUDIO, Kind.DOCUMENT),
    val containers: Boolean = true, val duplicates: Boolean = true, val uri: String? = null, val name: String = "",
)

/** [fraction] null bo'lsa — umumiy hajm hali noma'lum. Foiz faqat haqiqiy hisobdan olinadi. */
data class ScanState(
    val session: Long, val mode: Mode, val phase: String = "", val current: String = "", val fraction: Float? = null,
    val scanned: Long = 0, val found: Int = 0, val recoverable: Map<Kind, Int> = emptyMap(), val running: Boolean = true, val error: String? = null,
)

object Access {
    fun allFiles(ctx: Context): Boolean = if (Build.VERSION.SDK_INT >= 30) Environment.isExternalStorageManager() else has(ctx, android.Manifest.permission.READ_EXTERNAL_STORAGE)
    fun has(ctx: Context, p: String) = ctx.checkSelfPermission(p) == android.content.pm.PackageManager.PERMISSION_GRANTED
    /** Yengil variantda SMS/qo'ng'iroq ruxsati manifestda yo'q: tegishli bo'limlar ham ko'rsatilmaydi. */
    fun declared(ctx: Context, p: String) = ctx.packageManager.getPackageInfo(ctx.packageName, android.content.pm.PackageManager.GET_PERMISSIONS).requestedPermissions.orEmpty().contains(p)
    fun anyMedia(ctx: Context) = allFiles(ctx) || (if (Build.VERSION.SDK_INT >= 33) listOf(android.Manifest.permission.READ_MEDIA_IMAGES, android.Manifest.permission.READ_MEDIA_VIDEO, android.Manifest.permission.READ_MEDIA_AUDIO) else listOf(android.Manifest.permission.READ_EXTERNAL_STORAGE)).any { has(ctx, it) }

    @Suppress("DEPRECATION")
    fun volumes(ctx: Context): List<File> = if (Build.VERSION.SDK_INT >= 30) ctx.getSystemService(StorageManager::class.java).storageVolumes.mapNotNull { it.directory }
    else ctx.getExternalFilesDirs(null).filterNotNull().map { File(it.path.substringBefore("/Android/data")) }
}

class Scanner(private val ctx: Context, private val dao: EsimdaDao, private val opener: Opener, private val session: Long, private val req: ScanRequest, private val report: (ScanState) -> Unit) {
    private var state = ScanState(session, req.mode)
    private val batch = ArrayList<Found>()
    private val counts = HashMap<Kind, Int>()
    private var total = 0
    private var serial = 0
    private var lastReport = 0L
    val snapshot get() = state

    private fun push(force: Boolean = false, change: ScanState.() -> ScanState) {
        state = state.change().copy(found = total, recoverable = counts.toMap())
        val now = System.nanoTime() / 1_000_000
        if (force || now - lastReport > 120) { lastReport = now; report(state) }
    }

    private suspend fun add(f: Found) {
        if (f.kind !in req.kinds) return
        batch += if (f.recoverable) dated(f) else f
        if (batch.size >= 250) flush()
    }

    /**
     * Kesh va savatdagi faylning tizim sanasi ko'pincha noto'g'ri. Haqiqiy sana avval fayl ichidan
     * (EXIF, mvhd), keyin nomidan olinadi: "oxirgi 2 yil" filtri shunga tayanadi.
     */
    private fun dated(f: Found): Found {
        var camera = false
        val inside = runCatching {
            when (f.type) {
                FileType.JPEG, FileType.HEIC, FileType.WEBP, FileType.PNG -> if (f.size > (40L shl 20)) null else opener.stream(f).use { s ->
                    val e = androidx.exifinterface.media.ExifInterface(s.buffered())
                    camera = !e.getAttribute("Make").isNullOrBlank()
                    @Suppress("RestrictedApi") (e.dateTimeOriginal ?: e.dateTime)?.takeIf { it > 946_684_800_000 }
                }
                FileType.MP4, FileType.MOV, FileType.GP3 -> if (f.scheme == Scheme.ZIP) null else opener.source(f.scheme, f.path).use { Formats.movieDate(Cursor(it), f.offset) }
                else -> null
            }
        }.getOrNull()
        val date = inside ?: (if (f.region) null else Places.dateInName(f.entry.ifEmpty { f.name })) ?: f.date
        return f.copy(date = date, app = f.app ?: if (camera) Places.CAMERA else null)
    }

    private suspend fun flush() {
        if (batch.isEmpty()) return
        val ids = dao.addFound(batch)
        batch.forEachIndexed { i, f -> if (ids[i] >= 0) { total++; if (f.recoverable) counts.merge(f.kind, 1, Int::plus) } }
        batch.clear()
        push(true) { this }
    }

    suspend fun run() {
        try {
            when (req.mode) {
                Mode.QUICK, Mode.DEEP -> device(req.mode == Mode.DEEP)
                Mode.FOLDER -> folder(Uri.parse(req.uri))
                Mode.IMPORT -> backup(Uri.parse(req.uri), req.name)
                Mode.ROOT -> root()
            }
            flush()
            if (req.duplicates && req.mode != Mode.QUICK) duplicates()
        } finally {
            kotlinx.coroutines.withContext(kotlinx.coroutines.NonCancellable) { flush() }
        }
    }

    // ---- Telefon xotirasi ----

    private suspend fun device(deep: Boolean) {
        push(true) { copy(phase = t("Galereya ma’lumotlari o‘qilmoqda")) }
        val known = HashSet<String>()
        val ids = HashSet<Long>()
        mediaStore(known, ids)
        flush()

        push(true) { copy(phase = t("Papkalar ro‘yxati tuzilmoqda"), fraction = null) }
        val files = ArrayList<File>()
        val own = ctx.packageName
        Access.volumes(ctx).forEach { root ->
            val stack = ArrayDeque(listOf(root))
            while (stack.isNotEmpty()) {
                coroutineContext.ensureActive()
                val dir = stack.removeLast()
                push { copy(current = dir.path) }
                dir.listFiles()?.forEach { f -> if (f.isDirectory) { if (f.name != own && !Places.isForeign(f.path + "/")) stack.add(f) } else files.add(f) }
            }
        }
        push(true) { copy(phase = t("Fayllar tekshirilmoqda"), fraction = 0f) }
        val boxes = ArrayList<File>()
        files.forEachIndexed { i, f ->
            coroutineContext.ensureActive()
            push { copy(current = f.path, scanned = i + 1L, fraction = (i + 1f) / files.size) }
            if (f.path in known) return@forEachIndexed
            if (Places.isContainer(f.path)) { boxes += f; return@forEachIndexed }
            runCatching { file(f, deep, ids) }
        }
        push(true) { copy(scanned = files.size.toLong()) }
        flush()
        if (deep && req.containers) boxes.filter { it.length() > 4096 }.forEach { b ->
            push(true) { copy(phase = t("Kesh ichidan qidirilmoqda"), current = b.path, fraction = 0f) }
            carve(Scheme.FILE, b.path, b.name, Origin.CACHE, 1, b.lastModified())
        }
    }

    private suspend fun mediaStore(known: MutableSet<String>, ids: MutableSet<Long>) {
        val hasTrash = Build.VERSION.SDK_INT >= 30
        val base = MediaStore.Files.getContentUri("external")
        @Suppress("DEPRECATION")
        val cols = mutableListOf(MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DATA, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_MODIFIED, MediaStore.MediaColumns.DATE_TAKEN, MediaStore.Files.FileColumns.MEDIA_TYPE)
        if (hasTrash) cols += MediaStore.MediaColumns.IS_TRASHED
        val args = Bundle().apply {
            if (hasTrash) putInt(MediaStore.QUERY_ARG_MATCH_TRASHED, MediaStore.MATCH_INCLUDE)
            putString(ContentResolver.QUERY_ARG_SQL_SELECTION, "${MediaStore.MediaColumns.SIZE} > 0")
        }
        ctx.contentResolver.query(base, cols.toTypedArray(), args, null)?.use { c ->
            val n = c.count.coerceAtLeast(1)
            while (c.moveToNext()) {
                coroutineContext.ensureActive()
                val id = c.getLong(0)
                ids += id
                val path = c.getString(1).orEmpty()
                val name = c.getString(2) ?: path.substringAfterLast('/')
                val trashed = hasTrash && c.getInt(7) == 1
                push { copy(current = name, scanned = c.position + 1L, fraction = (c.position + 1f) / n) }
                val type = FileType.ofName(name) ?: FileType.ofName(path)
                if (type == null || type.kind == Kind.OTHER) continue
                if (path.isNotEmpty()) { known += path; if (Places.isForeign(path)) continue }
                val uri = ContentUris.withAppendedId(when (c.getInt(6)) {
                    MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE -> MediaStore.Images.Media.EXTERNAL_CONTENT_URI
                    MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO -> MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    MediaStore.Files.FileColumns.MEDIA_TYPE_AUDIO -> MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
                    else -> base
                }, id).toString()
                val origin = if (trashed) Origin.TRASH else Places.classify(path)?.takeIf { it != Origin.TRASH } ?: Origin.GALLERY
                val direct = path.isNotEmpty() && File(path).canRead()
                val scheme = if (direct) Scheme.FILE else Scheme.URI
                val at = if (direct) path else uri
                val live = origin == Origin.GALLERY
                val checked = if (live) null else runCatching { opener.source(scheme, at).use { Formats.check(it, type) } }.getOrNull()
                val real = checked?.first ?: type
                val v = Assess.judge(origin, if (checked != null) checked.first else type, checked?.second)
                add(Found(sessionId = session, name = Places.cleanName(name), scheme = scheme, path = at, type = real, kind = real.kind, size = c.getLong(3),
                    date = c.getLong(5).takeIf { it > 0 } ?: (c.getLong(4) * 1000), origin = origin, status = v.status, confidence = v.confidence, reason = v.reason,
                    recoverable = !live, app = Places.app(path), mediaUri = uri))
            }
        }
    }

    private suspend fun file(f: File, deep: Boolean, ids: Set<Long>) {
        val size = f.length()
        if (size < 512) return
        val origin = Places.classify(f.path)
        val named = FileType.ofName(f.name)
        // Kengaytmasi noma'lum fayllar chuqur rejimda yoki savatda bo'lsa imzosi bo'yicha tekshiriladi
        val sniff = named == null && (deep || origin == Origin.RECYCLE || origin == Origin.TRASH)
        if (named == null && !sniff) return
        if (named == FileType.TXT && origin != null && origin != Origin.RECYCLE && origin != Origin.TRASH) return
        var type = named
        var extent: Extent? = null
        if (origin != null || sniff) FileSource(f).use { s ->
            val head = if (sniff) Formats.sniff(Cursor(s, 4096)) ?: return else null
            if (head == FileType.ZIP) return
            val (real, e) = Formats.check(s, named)
            type = real; extent = e
        }
        val kind = (type ?: named)?.kind ?: return
        if (kind == Kind.OTHER) return
        val from = origin ?: if (sniff) Origin.HIDDEN else Origin.GALLERY
        var v = Assess.judge(from, type, extent)
        var recoverable = from != Origin.GALLERY
        if (from == Origin.THUMBNAIL) f.name.substringBefore('.').toLongOrNull()?.let { id ->
            // Android thumbnail nomi — originalning raqami. Original yo'q bo'lsa, demak u o'chirilgan.
            if (id in ids) { recoverable = false; v = v.copy(reason = v.reason + " " + t("Originali telefonda bor.")) } else v = v.copy(reason = v.reason + " " + t("Originali o‘chirilgan."))
        }
        add(Found(sessionId = session, name = Places.cleanName(f.name).let { n -> if (named == null && type != null) "$n.${type!!.ext}" else n }, scheme = Scheme.FILE, path = f.path, type = type, kind = kind,
            size = size, date = f.lastModified(), origin = from, status = v.status, confidence = v.confidence, reason = v.reason, recoverable = recoverable, app = Places.app(f.path)))
    }

    // ---- Tanlangan papka, arxiv yoki obraz ----

    private suspend fun folder(tree: Uri) {
        push(true) { copy(phase = t("Papka o‘qilmoqda")) }
        entries(TreeArchive(ctx, tree), Scheme.URI, "") { path -> Places.classify("/$path") }
    }

    private suspend fun backup(uri: Uri, name: String) {
        push(true) { copy(phase = t("Backup o‘qilmoqda"), current = name) }
        val type = opener.source(Scheme.URI, uri.toString()).use { Formats.sniff(Cursor(it)) }
        if (type in setOf(FileType.ZIP, FileType.DOCX, FileType.XLSX) ) {
            ZipArchive(opener.channel(uri)).use { entries(it, Scheme.ZIP, uri.toString()) { Origin.BACKUP } }
        } else {
            val disk = opener.source(Scheme.URI, uri.toString()).use { s -> name.substringAfterLast('.').lowercase() in setOf("img", "dd", "raw", "iso") || Cursor(s).let { it.u8(510) == 0x55 && it.u8(511) == 0xAA } }
            push(true) { copy(phase = t("Fayl ichidan qidirilmoqda"), fraction = 0f) }
            carve(Scheme.URI, uri.toString(), name, if (disk) Origin.DISK else Origin.BACKUP, if (disk) 512 else 1, 0)
        }
    }

    private suspend fun entries(a: Archive, scheme: Scheme, container: String, origin: (String) -> Origin?) {
        val list = a.entries
        push(true) { copy(phase = t("Fayllar tekshirilmoqda"), fraction = 0f) }
        list.forEachIndexed { i, e ->
            coroutineContext.ensureActive()
            push { copy(current = e.path, scanned = i + 1L, fraction = (i + 1f) / list.size) }
            val named = FileType.ofName(e.name)
            if (e.size in 0..511 || Places.isForeign("/" + e.path)) return@forEachIndexed
            val from = origin(e.path) ?: if (named == null) Origin.HIDDEN else Origin.GALLERY
            // Arxiv ichida to'liq tekshirish qimmat: kichik fayllar to'liq, kattalari boshi bo'yicha tekshiriladi
            val probe = runCatching {
                a.open(e).use { s ->
                    if (e.size in 1..(24L shl 20)) Formats.check(BytesSource(s.readBytes()), named)
                    else ByteArray(4096).let { b -> var n = 0; while (n < b.size) { val k = s.read(b, n, b.size - n); if (k < 0) break; n += k }; (Formats.sniff(Cursor(BytesSource(b.copyOf(n)))) ?: named) to null }
                }
            }.getOrNull()
            val type = probe?.first
            val kind = (type ?: named)?.kind ?: return@forEachIndexed
            if (kind == Kind.OTHER || (named == FileType.TXT && from == Origin.BACKUP)) return@forEachIndexed
            val v = if (probe == null) Verdict(Status.UNKNOWN, 0, t("Arxivdan o‘qib bo‘lmadi. Arxiv parolli yoki buzilgan bo‘lishi mumkin.")) else Assess.judge(from, type, probe.second)
            add(Found(sessionId = session, name = if (named == null && type != null) "${e.name}.${type.ext}" else e.name, scheme = scheme, path = if (scheme == Scheme.ZIP) container else e.id, entry = if (scheme == Scheme.ZIP) e.path else "",
                type = type, kind = kind, size = e.size.coerceAtLeast(0), date = e.time.coerceAtLeast(0), origin = from, status = v.status, confidence = v.confidence, reason = v.reason, recoverable = from != Origin.GALLERY, app = Places.app(e.path) ?: Places.app(req.name)))
        }
        push(true) { copy(scanned = list.size.toLong()) }
    }

    private suspend fun carve(scheme: Scheme, path: String, name: String, origin: Origin, step: Int, date: Long) {
        val job = coroutineContext
        opener.source(scheme, path).use { src ->
            val size = src.size.coerceAtLeast(1)
            Carver(step, req.kinds).scan(src, onProgress = { p -> push { copy(fraction = (p.toFloat() / size).coerceIn(0f, 1f), scanned = p) }; job.isActive }) { c ->
                val v = Assess.judge(origin, c.type, Extent(c.length, c.complete, c.note))
                val f = Found(sessionId = session, name = "topildi_%04d.%s".format(++serial, c.type.ext), scheme = scheme, path = path, offset = c.offset, region = true, type = c.type, kind = c.type.kind,
                    size = c.length, date = date, origin = origin, status = v.status, confidence = v.confidence, reason = v.reason, recoverable = true, app = Places.app(name))
                runBlocking { add(f) }
            }
            coroutineContext.ensureActive()
        }
        flush()
    }

    // ---- Root ----

    private suspend fun root() {
        push(true) { copy(phase = t("Root ruxsati tekshirilmoqda")) }
        val info = Root.probe()
        if (!info.granted) error(info.error)
        val list = Root.galleryFiles()
        push(true) { copy(phase = t("Galereya keshi va savati o‘qilmoqda"), fraction = 0f) }
        list.forEachIndexed { i, f ->
            coroutineContext.ensureActive()
            push { copy(current = f.path, scanned = i + 1L, fraction = (i + 1f) / list.size) }
            if (f.size > 64L shl 20 && !Places.isContainer(f.path)) return@forEachIndexed
            if (Places.isContainer(f.path)) { if (req.containers) carve(Scheme.ROOT, f.path, f.path.substringAfterLast('/'), Origin.CACHE, 1, f.time); return@forEachIndexed }
            val (type, e) = runCatching { Root.cat(f.path).use { Formats.check(BytesSource(it.readBytes())) } }.getOrNull() ?: return@forEachIndexed
            if (type == null || type.kind == Kind.OTHER) return@forEachIndexed
            val from = Places.classify(f.path)?.takeIf { it != Origin.HIDDEN } ?: Origin.CACHE
            val v = Assess.judge(from, type, e)
            val name = f.path.substringAfterLast('/').let { if (FileType.ofName(it) == null) "$it.${type.ext}" else it }
            add(Found(sessionId = session, name = name, scheme = Scheme.ROOT, path = f.path, type = type, kind = type.kind, size = f.size, date = f.time, origin = from, status = v.status, confidence = v.confidence, reason = v.reason, recoverable = true))
        }
        flush()
        info.blocks.forEach { b ->
            push(true) { copy(phase = t("SD karta bloklari o‘qilmoqda"), current = b.path, fraction = 0f) }
            carve(Scheme.ROOT, b.path, "sd", Origin.DISK, 512, 0)
        }
    }

    // ---- Dublikatlar ----

    private suspend fun duplicates() {
        val list = dao.sameSize(session)
        if (list.isEmpty()) return
        push(true) { copy(phase = t("Dublikatlar solishtirilmoqda"), fraction = 0f) }
        val buf = ByteArray(1 shl 16)
        list.forEachIndexed { i, f ->
            coroutineContext.ensureActive()
            push { copy(current = f.name, fraction = (i + 1f) / list.size) }
            runCatching {
                val md = MessageDigest.getInstance("SHA-256")
                opener.stream(f).use { s -> while (true) { val n = s.read(buf); if (n < 0) break; md.update(buf, 0, n) } }
                dao.setSha(f.id, md.digest().joinToString("") { "%02x".format(it) })
            }
        }
    }
}
