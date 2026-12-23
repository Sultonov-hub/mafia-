package uz.qmgempire.esimda.scan

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import coil.ImageLoader
import coil.decode.DataSource
import coil.decode.ImageSource
import coil.fetch.FetchResult
import coil.fetch.Fetcher
import coil.fetch.SourceResult
import coil.key.Keyer
import coil.request.Options
import java.io.File
import java.io.FileInputStream
import java.io.InputStream
import java.nio.channels.FileChannel
import okio.buffer
import okio.source
import uz.qmgempire.esimda.core.Archive
import uz.qmgempire.esimda.core.ByteSource
import uz.qmgempire.esimda.core.ChannelSource
import uz.qmgempire.esimda.core.FileSource
import uz.qmgempire.esimda.core.RegionStream
import uz.qmgempire.esimda.core.ZipArchive
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.MsgRow
import uz.qmgempire.esimda.data.Scheme

/** Topilgan faylni qayerda bo'lsa ham faqat o'qish uchun ochadi. */
class Opener(private val ctx: Context) {
    private var zip: Pair<String, ZipArchive>? = null

    fun channel(uri: Uri): FileChannel {
        val fd = ctx.contentResolver.openFileDescriptor(uri, "r") ?: error("Fayl ochilmadi")
        val ch = FileInputStream(fd.fileDescriptor).channel
        val seekable = runCatching { ch.position(1); ch.position(0); ch.size() > 0 }.getOrDefault(false)
        if (seekable) return Held(fd, ch)
        // Bulut manbalari ixtiyoriy o'qishga ruxsat bermaydi: vaqtinchalik nusxa olamiz
        fd.close()
        val copy = File(ctx.cacheDir, "import/${uri.toString().hashCode().toUInt()}").apply { parentFile!!.mkdirs() }
        if (!copy.exists() || copy.length() == 0L) (ctx.contentResolver.openInputStream(uri) ?: error("Fayl ochilmadi")).use { i -> copy.outputStream().use(i::copyTo) }
        return FileInputStream(copy).channel
    }

    fun source(scheme: Scheme, path: String): ByteSource = when (scheme) {
        Scheme.FILE -> FileSource(File(path))
        Scheme.URI, Scheme.ZIP -> ChannelSource(channel(Uri.parse(path)))
        Scheme.ROOT -> RootSource(path)
    }

    @Synchronized fun stream(scheme: Scheme, path: String, entry: String = "", offset: Long = 0, size: Long = 0, region: Boolean = false): InputStream = when {
        region -> RegionStream(source(scheme, path), offset, size)
        scheme == Scheme.FILE -> File(path).inputStream()
        scheme == Scheme.URI -> ctx.contentResolver.openInputStream(Uri.parse(path)) ?: error("Fayl ochilmadi")
        scheme == Scheme.ROOT -> Root.cat(path)
        else -> {
            val z = zip?.takeIf { it.first == path }?.second ?: run { zip?.second?.close(); ZipArchive(channel(Uri.parse(path))).also { zip = path to it } }
            z.open(z.entries.firstOrNull { it.path == entry } ?: error("Arxivda topilmadi"))
        }
    }

    fun stream(f: Found) = stream(f.scheme, f.path, f.entry, f.offset, f.size, f.region)

    /** Video/audio pleyer va tashqi ilovalar uchun: oddiy fayl bo'lsa o'zi, aks holda vaqtinchalik nusxa. */
    @Synchronized fun local(f: Found): File {
        if (f.scheme == Scheme.FILE && !f.region) return File(f.path)
        val dir = File(ctx.cacheDir, "preview").apply { mkdirs() }
        val out = File(dir, "${f.id}.${f.type?.ext ?: "bin"}")
        if (out.length() != f.size || f.size == 0L) {
            dir.listFiles()?.sortedByDescending { it.lastModified() }?.drop(8)?.forEach { it.delete() }
            stream(f).use { i -> out.outputStream().use(i::copyTo) }
        }
        return out
    }

    private class Held(private val fd: android.os.ParcelFileDescriptor, private val c: FileChannel) : FileChannel() {
        override fun read(dst: java.nio.ByteBuffer?) = c.read(dst)
        override fun read(dsts: Array<out java.nio.ByteBuffer>?, offset: Int, length: Int) = c.read(dsts, offset, length)
        override fun read(dst: java.nio.ByteBuffer?, position: Long) = c.read(dst, position)
        override fun write(src: java.nio.ByteBuffer?): Int = throw UnsupportedOperationException()
        override fun write(srcs: Array<out java.nio.ByteBuffer>?, offset: Int, length: Int): Long = throw UnsupportedOperationException()
        override fun write(src: java.nio.ByteBuffer?, position: Long): Int = throw UnsupportedOperationException()
        override fun position() = c.position()
        override fun position(newPosition: Long): FileChannel = apply { c.position(newPosition) }
        override fun size() = c.size()
        override fun truncate(size: Long): FileChannel = throw UnsupportedOperationException()
        override fun force(metaData: Boolean) = Unit
        override fun transferTo(position: Long, count: Long, target: java.nio.channels.WritableByteChannel?) = c.transferTo(position, count, target)
        override fun transferFrom(src: java.nio.channels.ReadableByteChannel?, position: Long, count: Long): Long = throw UnsupportedOperationException()
        override fun map(mode: MapMode?, position: Long, size: Long) = c.map(mode, position, size)
        override fun lock(position: Long, size: Long, shared: Boolean) = c.lock(position, size, shared)
        override fun tryLock(position: Long, size: Long, shared: Boolean) = c.tryLock(position, size, shared)
        override fun implCloseChannel() { c.close(); fd.close() }
    }
}

/** Foydalanuvchi tanlagan papka (Storage Access Framework). */
class TreeArchive(private val ctx: Context, tree: Uri) : Archive {
    override val entries: List<Archive.Entry> = buildList {
        val cols = arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE, DocumentsContract.Document.COLUMN_SIZE, DocumentsContract.Document.COLUMN_LAST_MODIFIED)
        val queue = ArrayDeque(listOf(DocumentsContract.getTreeDocumentId(tree) to ""))
        while (queue.isNotEmpty()) {
            val (doc, prefix) = queue.removeFirst()
            runCatching {
                ctx.contentResolver.query(DocumentsContract.buildChildDocumentsUriUsingTree(tree, doc), cols, null, null, null)?.use { c ->
                    while (c.moveToNext()) {
                        val path = prefix + c.getString(1)
                        if (c.getString(2) == DocumentsContract.Document.MIME_TYPE_DIR) queue.add(c.getString(0) to "$path/")
                        else add(Archive.Entry(path, c.getLong(3), c.getLong(4), DocumentsContract.buildDocumentUriUsingTree(tree, c.getString(0)).toString()))
                    }
                }
            }
        }
    }

    override fun open(e: Archive.Entry): InputStream = ctx.contentResolver.openInputStream(Uri.parse(e.id)) ?: error("Fayl ochilmadi")
}

/** Coil uchun: [Found] va chat rasmlarini konteyner ichidan ham ko'rsatadi. */
class FoundFetcher(private val opener: Opener, private val data: Any, private val options: Options) : Fetcher {
    override suspend fun fetch(): FetchResult = kotlinx.coroutines.runInterruptible {
        val s = when (data) {
            is Found -> if (data.kind == Kind.VIDEO) {
                val f = opener.local(data)
                return@runInterruptible SourceResult(ImageSource(f.toOkio(), okio.FileSystem.SYSTEM), data.type?.mime ?: "video/mp4", DataSource.DISK)
            } else opener.stream(data)
            is MsgRow -> opener.stream(data.scheme!!, data.path, data.entry)
            else -> error("?")
        }
        SourceResult(ImageSource(s.source().buffer(), options.context), null, DataSource.DISK)
    }

    private fun File.toOkio() = with(okio.Path.Companion) { this@toOkio.toOkioPath() }

    class Factory(private val opener: Opener) : Fetcher.Factory<Any> {
        override fun create(data: Any, options: Options, imageLoader: ImageLoader): Fetcher? = if (data is Found || data is MsgRow) FoundFetcher(opener, data, options) else null
    }

    object Keys : Keyer<Any> {
        override fun key(data: Any, options: Options): String? = when (data) {
            is Found -> "f:${data.path}:${data.offset}:${data.entry}:${data.size}"
            is MsgRow -> "m:${data.path}:${data.entry}"
            else -> null
        }
    }
}
