package uz.qmgempire.esimda.ui

import android.content.Intent
import android.graphics.Bitmap
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.widget.MediaController
import android.widget.VideoView
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.gestures.rememberTransformableState
import androidx.compose.foundation.gestures.transformable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.automirrored.rounded.Sort
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.FileProvider
import androidx.exifinterface.media.ExifInterface
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import coil.compose.SubcomposeAsyncImage
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.*
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.Prefs
import uz.qmgempire.esimda.data.Recovered
import uz.qmgempire.esimda.data.Scheme
import uz.qmgempire.esimda.scan.Opener
import uz.qmgempire.esimda.scan.Saver

fun date(ms: Long, time: Boolean = false): String = if (ms <= 0) t("Sana noma’lum") else SimpleDateFormat(if (time) "dd.MM.yyyy HH:mm" else "dd.MM.yyyy", Locale.ROOT).format(Date(ms))

@Composable
fun Thumb(model: Any, kind: Kind, modifier: Modifier = Modifier, big: Boolean = true) = Box(modifier.background(C.High), Alignment.Center) {
    if (kind == Kind.IMAGE || (kind == Kind.VIDEO && big)) SubcomposeAsyncImage(model, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop, error = { Box(contentAlignment = Alignment.Center) { Icon(if (kind == Kind.IMAGE) Icons.Rounded.BrokenImage else kind.icon, null, Modifier.size(30.dp), C.Muted) } })
    else DepthIcon(kind.icon, C.Lilac, 30.dp)
    if (kind == Kind.VIDEO) Icon(Icons.Rounded.PlayCircle, null, Modifier.size(28.dp), Color.White)
}

@OptIn(ExperimentalFoundationApi::class, ExperimentalMaterial3Api::class)
@Composable
fun FoundScreen(vm: MainVm, nav: Nav) {
    val f by vm.filter.collectAsStateWithLifecycle()
    val list by vm.files.collectAsStateWithLifecycle()
    val sel by vm.selection.collectAsStateWithLifecycle()
    val statuses by remember(f.session) { vm.g.dao.statusCounts(f.session) }.collectAsStateWithLifecycle(emptyList())
    val grid = rememberLazyGridState()
    var sort by remember { mutableStateOf(false) }
    val items = list.orEmpty()
    LaunchedEffect(grid, items.size) { snapshotFlow { grid.layoutInfo.visibleItemsInfo.lastOrNull()?.index ?: 0 }.collect { if (items.size >= f.limit && it > items.size - 60) vm.filter.value = f.copy(limit = f.limit + 600) } }
    fun set(n: Filter) { vm.filter.value = n.copy(limit = 300) }
    if (f.session == 0L) { Page(f.kind?.title ?: t("Topilgan fayllar"), nav::back) { Empty(Icons.Rounded.Radar, t("Hali skanerlanmagan"), t("Avval telefonni tekshiring, topilgan fayllar shu yerda chiqadi."), t("Skanerlashni boshlash")) { nav.swap("mode") } }; return }

    Page(if (f.duplicates) t("Dublikatlar") else f.app ?: f.label ?: f.kind?.title ?: t("Topilgan fayllar"), nav::back, scroll = false, actions = {
        IconButton({ vm.selectAll() }, Modifier.testTag("select_all")) { Icon(Icons.Rounded.SelectAll, t("Hammasini tanlash")) }
        IconButton({ sort = true }) { Icon(Icons.AutoMirrored.Rounded.Sort, t("Tartiblash")) }
        DropdownMenu(sort, { sort = false }) { SortBy.entries.forEach { s -> DropdownMenuItem({ Text(s.title, color = if (s == f.sort) C.Cyan else C.Text) }, { sort = false; set(f.copy(sort = s)) }) } }
    }, bottom = if (sel.isEmpty()) null else ({
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            GhostButton(t("Bekor"), Modifier.weight(.6f)) { vm.selection.value = emptySet() }
            NeonButton(t("Tiklash (%d)", sel.size), Modifier.weight(1.4f), Icons.Rounded.Restore, tag = "recover") { nav.go("confirm") }
        }
    })) {
        OutlinedTextField(f.text, { set(f.copy(text = it)) }, Modifier.fillMaxWidth().padding(horizontal = 20.dp).testTag("search"), singleLine = true, shape = RoundedCornerShape(14.dp), placeholder = { Text(t("Masalan: o‘tgan yil telegram rasmlar"), color = C.Muted, maxLines = 1) },
            leadingIcon = { Icon(Icons.Rounded.Search, null) }, trailingIcon = { if (f.text.isNotEmpty()) IconButton({ set(f.copy(text = "")) }) { Icon(Icons.Rounded.Close, t("Tozalash")) } })
        Pills {
            Pill(if (f.existing) t("Hamma fayllar") else t("Tiklanadigan"), true, C.Blue, "existing") { set(f.copy(existing = !f.existing, status = null)) }
            Kind.entries.filter { it != Kind.OTHER }.forEach { k -> Pill(k.title, f.kind == k) { set(f.copy(kind = if (f.kind == k) null else k)) } }
            Status.entries.forEach { s -> statuses.firstOrNull { it.name == s.name }?.let { c -> Pill("${s.title} · ${humanCount(c.n)}", f.status == s, s.color()) { set(f.copy(status = if (f.status == s) null else s)) } } }
        }
        val from = remember { sinceMs() }
        Pills {
            Pill(t("%d-yildan beri", sinceYear), f.since != null, C.Good, "two_years") { set(f.copy(since = if (f.since != null) null else from, before = null)) }
            Pill(t("Kamera + Telegram"), f.mine, C.Cyan, "mine") { set(f.copy(mine = !f.mine, app = null)) }
            listOf(Places.CAMERA, "Telegram", "WhatsApp").forEach { a -> Pill(a, f.app == a, C.Cyan, "app_$a") { set(f.copy(app = if (f.app == a) null else a, mine = false)) } }
            Pill(t("%d-yildan eski", sinceYear), f.before != null, C.Good, "older") { set(f.copy(before = if (f.before != null) null else from, since = null)) }
        }
        if (list != null && items.isEmpty()) Empty(Icons.Rounded.SearchOff, t("Mos fayl yo‘q"), if (f.existing) t("Filtr yoki qidiruvni o‘zgartiring.") else t("Tiklanadigan nusxa topilmadi. Telefondagi bor fayllarni ko‘rish uchun quyidagini bosing."), if (f.existing) null else t("Hamma fayllarni ko‘rsatish")) { set(Filter(f.session, f.kind, app = f.app, since = f.since, before = f.before, mine = f.mine, existing = true)) }
        if (list != null && items.size < 30) Box(Modifier.padding(horizontal = 20.dp)) { RowItem(Icons.Rounded.ManageSearch, t("Kerakli surat chiqmadimi?"), t("Google Foto, Telegram va eski telefondan qaytarish yo‘llari"), C.Cyan, { nav.go("old") }, "old") }
        LazyVerticalGrid(GridCells.Adaptive(108.dp), Modifier.weight(1f).testTag("grid"), grid, contentPadding = PaddingValues(20.dp, 0.dp, 20.dp, 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            items(items, key = { it.id }) { x ->
                val on = x.id in sel
                Column(Modifier.combinedClickable(onLongClick = { vm.toggle(x.id) }) { if (sel.isEmpty()) nav.go("preview/${x.id}") else vm.toggle(x.id) }.testTag("file")) {
                    Box(Modifier.aspectRatio(1f).clip(RoundedCornerShape(14.dp)).border(if (on) 2.dp else 1.dp, if (on) C.Cyan else C.Line, RoundedCornerShape(14.dp))) {
                        // Konteyner ichidagi katta videoni ro'yxatda ochish telefonni sekinlashtiradi
                        Thumb(x, x.kind, Modifier.fillMaxSize(), big = x.scheme == Scheme.FILE && !x.region)
                        Box(Modifier.align(Alignment.BottomStart).padding(7.dp).size(11.dp).clip(CircleShape).background(C.Bg).padding(2.dp).clip(CircleShape).background(x.status.color()))
                        if (on) Icon(Icons.Rounded.CheckCircle, t("Tanlangan"), Modifier.align(Alignment.TopEnd).padding(5.dp).clip(CircleShape).background(C.Bg), C.Cyan)
                    }
                    Text(x.name, Modifier.padding(top = 5.dp), maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.labelSmall)
                    Text("${humanSize(x.size)} · ${x.confidence}%", color = C.Muted, style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
}

private data class Details(val rows: List<Pair<String, String>>, val text: String? = null, val page: Bitmap? = null, val media: File? = null, val error: String? = null)

private fun details(ctx: android.content.Context, opener: Opener, f: Found): Details {
    val rows = ArrayList<Pair<String, String>>()
    var text: String? = null; var page: Bitmap? = null; var media: File? = null
    val error = runCatching {
        when {
            f.kind == Kind.IMAGE -> opener.stream(f).use { s ->
                val e = ExifInterface(s.buffered())
                fun a(tag: String) = e.getAttribute(tag)?.takeIf { it.isNotBlank() && it != "0" }
                a(ExifInterface.TAG_DATETIME_ORIGINAL)?.let { rows += t("Olingan vaqti") to it }
                listOfNotNull(a(ExifInterface.TAG_MAKE), a(ExifInterface.TAG_MODEL)).distinct().joinToString(" ").takeIf { it.isNotBlank() }?.let { rows += t("Kamera") to it }
                e.latLong?.let { rows += t("Joylashuv") to "%.4f, %.4f".format(Locale.ROOT, it[0], it[1]) }
            }.also {
                val o = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
                opener.stream(f).use { android.graphics.BitmapFactory.decodeStream(it, null, o) }
                if (o.outWidth > 0) rows.add(0, t("O‘lchami") to "${o.outWidth} × ${o.outHeight}")
            }
            f.kind == Kind.VIDEO || f.kind == Kind.AUDIO -> {
                media = opener.local(f)
                MediaMetadataRetriever().apply {
                    setDataSource(media!!.path)
                    extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull()?.let { rows += t("Davomiyligi") to "%d:%02d".format(it / 60000, it / 1000 % 60) }
                    val w = extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH); val h = extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)
                    if (w != null && h != null) rows += t("O‘lchami") to "$w × $h"
                    extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST)?.let { rows += t("Ijrochi") to it }
                    release()
                }
            }
            f.type == FileType.TXT -> text = opener.stream(f).use { s -> ByteArray(6000).let { b -> val n = s.read(b); if (n > 0) b.copyOf(n).decodeToString() else "" } }
            f.type == FileType.PDF -> android.os.ParcelFileDescriptor.open(opener.local(f), android.os.ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
                android.graphics.pdf.PdfRenderer(fd).use { r ->
                    rows += t("Sahifalar") to "${r.pageCount}"
                    r.openPage(0).use { p -> page = Bitmap.createBitmap(1000, 1000 * p.height / p.width, Bitmap.Config.ARGB_8888).also { it.eraseColor(android.graphics.Color.WHITE); p.render(it, null, null, android.graphics.pdf.PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY) } }
                }
            }
        }
    }.exceptionOrNull()
    return Details(rows, text, page, media, error?.let { it.message ?: it.javaClass.simpleName })
}

@Composable
fun PreviewScreen(vm: MainVm, nav: Nav, id: Long) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var file by remember { mutableStateOf<Found?>(null) }
    var info by remember { mutableStateOf<Details?>(null) }
    var message by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(id) { file = vm.g.dao.found(id); file?.let { f -> info = withContext(Dispatchers.IO) { details(ctx, vm.g.opener, f) } } }
    val untrash = rememberLauncherForActivityResult(ActivityResultContracts.StartIntentSenderForResult()) { if (it.resultCode == android.app.Activity.RESULT_OK) message = t("Fayl galereyadagi eski joyiga qaytdi.") }
    val f = file ?: return Page("", nav::back) { CircularProgressIndicator(color = C.Cyan) }
    Page(f.name, nav::back, bottom = {
        if (Build.VERSION.SDK_INT >= 30 && f.origin == Origin.TRASH && f.mediaUri != null) GhostButton(t("Savatdan eski joyiga qaytarish"), icon = Icons.Rounded.SettingsBackupRestore, color = C.Good, tag = "untrash") {
            runCatching { untrash.launch(IntentSenderRequest.Builder(MediaStore.createTrashRequest(ctx.contentResolver, listOf(Uri.parse(f.mediaUri)), false).intentSender).build()) }.onFailure { message = t("Tizim ruxsat bermadi. «Nusxasini tiklash»dan foydalaning.") }
        }
        NeonButton(if (f.recoverable) t("Nusxasini tiklash") else t("Nusxasini saqlash"), icon = Icons.Rounded.Restore, enabled = f.status != Status.UNKNOWN, tag = "recover_one") { vm.selection.value = setOf(f.id); nav.go("confirm") }
    }) {
        message?.let { Note(it, C.Good) }
        Box(Modifier.fillMaxWidth().clip(Round).background(Color.Black)) {
            val d = info
            when {
                f.kind == Kind.IMAGE -> Zoom { SubcomposeAsyncImage(f, f.name, Modifier.fillMaxSize(), contentScale = ContentScale.Fit, loading = { Box(contentAlignment = Alignment.Center) { CircularProgressIndicator(color = C.Cyan) } }, error = { Broken(t("Rasm ochilmadi. Fayl buzilgan yoki telefon bu formatni ochmaydi.")) }) }
                d == null -> Box(Modifier.fillMaxWidth().height(200.dp), Alignment.Center) { CircularProgressIndicator(color = C.Cyan) }
                d.error != null -> Box(Modifier.fillMaxWidth().height(200.dp)) { Broken(t("Faylni ochib bo‘lmadi: u buzilgan bo‘lishi mumkin.")) }
                f.kind == Kind.VIDEO -> Player(d.media!!)
                f.kind == Kind.AUDIO -> AudioPlayer(d.media!!)
                d.page != null -> Image(d.page.asImageBitmap(), t("Birinchi sahifa"), Modifier.fillMaxWidth(), contentScale = ContentScale.FillWidth)
                d.text != null -> Text(d.text, Modifier.padding(16.dp), style = MaterialTheme.typography.bodySmall)
                else -> Box(Modifier.fillMaxWidth().height(140.dp), Alignment.Center) { DepthIcon(f.kind.icon, C.Lilac, 54.dp) }
            }
        }
        Glass(glow = f.status.color()) {
            Row(verticalAlignment = Alignment.CenterVertically) { Tag(f.status.title, f.status.color()); Spacer(Modifier.weight(1f)); Text("${f.confidence}%", style = MaterialTheme.typography.titleLarge) }
            Bar(f.confidence / 100f)
            P(f.reason, C.Text)
        }
        Glass {
            (listOf(t("Manba") to f.origin.title, t("Joyi") to (if (f.entry.isNotEmpty()) f.entry else if (f.scheme == Scheme.URI) t("Tanlangan fayl") else f.path) + (if (f.region) " @ ${humanSize(f.offset)}" else ""), t("Hajmi") to humanSize(f.size), t("Turi") to (f.type?.ext?.uppercase() ?: "?"), t("Sana") to date(f.date, true)) +
                info?.rows.orEmpty() + listOfNotNull(f.label?.let { t("AI guruhi") to it }, f.sha?.let { "SHA-256" to it.take(16) + "…" })).forEach { (a, b) ->
                Row(Modifier.fillMaxWidth()) { Text(a, Modifier.width(118.dp), C.Muted, style = MaterialTheme.typography.bodyMedium); Text(b, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium) }
            }
        }
        GhostButton(t("Boshqa ilovada ochish"), icon = Icons.AutoMirrored.Rounded.OpenInNew) {
            scope.launch {
                message = runCatching {
                    val uri = if (f.scheme == Scheme.URI && !f.region) Uri.parse(f.path) else FileProvider.getUriForFile(ctx, "${ctx.packageName}.files", withContext(Dispatchers.IO) { vm.g.opener.local(f) })
                    ctx.startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW).setDataAndType(uri, f.type?.mime ?: "*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION), f.name))
                }.exceptionOrNull()?.let { t("Bu faylni ocha oladigan ilova topilmadi.") }
            }
        }
    }
}

@Composable
private fun Broken(text: String) = Column(Modifier.fillMaxSize().padding(20.dp), Arrangement.spacedBy(8.dp, Alignment.CenterVertically), Alignment.CenterHorizontally) { Icon(Icons.Rounded.BrokenImage, null, Modifier.size(44.dp), C.Muted); P(text) }

@Composable
private fun Zoom(content: @Composable () -> Unit) {
    var z by remember { mutableFloatStateOf(1f) }
    var x by remember { mutableFloatStateOf(0f) }
    var y by remember { mutableFloatStateOf(0f) }
    val s = rememberTransformableState { zoom, pan, _ -> z = (z * zoom).coerceIn(1f, 6f); if (z == 1f) { x = 0f; y = 0f } else { x += pan.x * z; y += pan.y * z } }
    Box(Modifier.fillMaxWidth().aspectRatio(1f).clipToBounds().transformable(s, canPan = { z > 1f }).graphicsLayer { scaleX = z; scaleY = z; translationX = x; translationY = y }) { content() }
}

@Composable
private fun Player(file: File) = AndroidView({ c -> VideoView(c).apply { setVideoPath(file.path); val m = MediaController(c); m.setAnchorView(this); setMediaController(m); setOnPreparedListener { seekTo(1) }; setOnErrorListener { _, _, _ -> true } } }, Modifier.fillMaxWidth().height(260.dp), onRelease = { it.stopPlayback() })

@Composable
private fun AudioPlayer(file: File) {
    val player = remember(file) { runCatching { MediaPlayer().apply { setDataSource(file.path); prepare() } }.getOrNull() }
    var on by remember { mutableStateOf(false) }
    var at by remember { mutableFloatStateOf(0f) }
    DisposableEffect(player) { player?.setOnCompletionListener { on = false; at = 0f }; onDispose { player?.release() } }
    if (player == null) { Box(Modifier.fillMaxWidth().height(140.dp)) { Broken(t("Audio ochilmadi")) }; return }
    LaunchedEffect(on) { while (on) { at = player.currentPosition.toFloat() / player.duration.coerceAtLeast(1); delay(200) } }
    Row(Modifier.fillMaxWidth().padding(16.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) {
        FilledIconButton({ if (on) player.pause() else player.start(); on = !on }, Modifier.size(56.dp)) { Icon(if (on) Icons.Rounded.Pause else Icons.Rounded.PlayArrow, if (on) t("To‘xtatish") else t("Eshitish")) }
        Slider(at, { at = it; player.seekTo((it * player.duration).toInt()) }, Modifier.weight(1f), colors = SliderDefaults.colors(thumbColor = C.Cyan, activeTrackColor = C.Cyan, inactiveTrackColor = C.Line))
    }
}

@Composable
fun ConfirmScreen(vm: MainVm, nav: Nav) {
    val sel by vm.selection.collectAsStateWithLifecycle()
    val s by vm.settings.collectAsStateWithLifecycle()
    var files by remember { mutableStateOf<List<Found>?>(null) }
    LaunchedEffect(sel) { files = withContext(Dispatchers.IO) { sel.chunked(900).flatMap { vm.g.dao.foundByIds(it) } } }
    val tree = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { u -> if (u != null) { runCatching { vm.g.app.contentResolver.takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) }; vm.set(Prefs.DEST, u.toString()) } }
    val list = files.orEmpty().filter { it.status != Status.UNKNOWN }
    val bytes = list.sumOf { it.size }
    val free = remember { Saver.free() }
    val dest = s?.destination
    val fits = dest != null || bytes < free - (100L shl 20)
    Page(t("Tiklashni tasdiqlang"), nav::back, bottom = {
        NeonButton(t("%d ta faylni tiklash", list.size), icon = Icons.Rounded.Restore, enabled = list.isNotEmpty() && fits, tag = "confirm") { val b = vm.g.jobs.startRecover(list.map { it.id }, dest); vm.selection.value = emptySet(); nav.swap("results/$b") }
    }) {
        Glass(glow = C.Cyan) { Text(humanSize(bytes), style = MaterialTheme.typography.displaySmall); P(t("%d ta fayl. Telefonda bo‘sh joy: %s", list.size, humanSize(free))) }
        Status.entries.forEach { st -> files.orEmpty().count { it.status == st }.takeIf { it > 0 }?.let { n -> RowItem(if (st == Status.ORIGINAL || st == Status.BACKUP) Icons.Rounded.VerifiedUser else Icons.Rounded.Info, "${st.title}: $n", when (st) {
            Status.ORIGINAL -> t("To‘liq fayl, sifati o‘zgarmaydi"); Status.BACKUP -> t("Zaxiradagi holatida tiklanadi"); Status.CACHE -> t("Kichik va past sifatli nusxa, original emas"); Status.PARTIAL -> t("Hammasi ochilmasligi mumkin"); Status.UNKNOWN -> t("Bularni tiklab bo‘lmaydi, tashlab ketiladi") }, st.color()) } }
        if (!fits) Note(t("Bo‘sh joy yetmaydi. Kamroq fayl tanlang yoki SD kartadagi papkani belgilang."), C.DangerText)
        H(t("Qayerga saqlansin?"))
        if (dest == null) RowItem(Icons.Rounded.PhotoLibrary, t("Galereyadagi ESIMDA papkasi"), list.map { Saver.folder(it.kind) }.distinct().joinToString(", ").ifBlank { "Pictures/ESIMDA" }, C.Good)
        else RowItem(Icons.Rounded.FolderOpen, t("Tanlangan papka"), Uri.parse(dest).lastPathSegment.orEmpty(), C.Good, { vm.set(Prefs.DEST, null) }) { Icon(Icons.Rounded.Close, t("Odatdagi joyga qaytish"), tint = C.Muted) }
        GhostButton(t("Boshqa papka tanlash"), icon = Icons.Rounded.CreateNewFolder) { tree.launch(null) }
        Muted(t("Topilgan joydagi fayl o‘zgarmaydi: yangi joyga nusxa yoziladi. Yo‘qotish muhim bo‘lsa, SD karta yoki USB’ga saqlagan ma’qul."))
    }
}

@Composable
fun ResultsScreen(vm: MainVm, nav: Nav, batch: Long) {
    val rows by remember { vm.g.dao.batch(batch) }.collectAsStateWithLifecycle(emptyList())
    val st by vm.g.jobs.recover.collectAsStateWithLifecycle()
    val x = st?.takeIf { it.batch == batch }
    val running = x?.running == true
    val ok = rows.count { it.uri != null }
    Page(if (running) t("Tiklanmoqda") else t("Tiklash natijasi"), nav::back, bottom = { if (!running) NeonButton(t("Bosh sahifa"), icon = Icons.Rounded.Home, tag = "home_button") { nav.home() } }) {
        if (running) Glass(glow = C.Cyan) { Text("${x!!.done} / ${x.total}", style = MaterialTheme.typography.headlineMedium); Bar(x.done.toFloat() / x.total.coerceAtLeast(1)); Muted(x.current) }
        else Glass(glow = if (ok > 0) C.Good else C.Danger, tag = "result") { Text(t("%d ta fayl tiklandi", ok), style = MaterialTheme.typography.headlineSmall); P(if (rows.size > ok) t("%d tasi tiklanmadi, sababi pastda.", rows.size - ok) else t("Hammasi saqlandi. Ochib ko‘rish uchun ustiga bosing.")) }
        rows.take(200).forEach { RecoveredRow(it) }
        if (rows.size > 200) Muted(t("Qolgan %d tasi «Tiklash tarixi»da.", rows.size - 200))
    }
}

@Composable
fun RecoveredRow(r: Recovered) {
    val ctx = LocalContext.current
    RowItem(if (r.uri != null) r.kind.icon else Icons.Rounded.ErrorOutline, r.name, if (r.uri != null) "${humanSize(r.size)} · ${r.status.title}" else r.error.orEmpty(), if (r.uri != null) C.Good else C.DangerText, onClick = if (r.uri == null) null else ({
        runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse(r.uri), r.mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)) }.onFailure { android.widget.Toast.makeText(ctx, t("Faylni ocha oladigan ilova topilmadi"), android.widget.Toast.LENGTH_SHORT).show() }
    })) { if (r.uri != null) Icon(Icons.AutoMirrored.Rounded.OpenInNew, t("Ochish"), tint = C.Muted) }
}
