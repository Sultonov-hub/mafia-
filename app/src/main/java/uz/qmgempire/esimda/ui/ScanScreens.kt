package uz.qmgempire.esimda.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.InsertDriveFile
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.core.humanCount
import uz.qmgempire.esimda.core.humanSize
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.Mode
import uz.qmgempire.esimda.data.Prefs
import uz.qmgempire.esimda.scan.Access
import uz.qmgempire.esimda.scan.Root
import uz.qmgempire.esimda.scan.ScanRequest

val Kind.title get() = when (this) { Kind.IMAGE -> t("Rasmlar"); Kind.VIDEO -> t("Videolar"); Kind.AUDIO -> t("Audio"); Kind.DOCUMENT -> t("Hujjatlar"); Kind.OTHER -> t("Boshqa") }
val Kind.icon get() = when (this) { Kind.IMAGE -> Icons.Rounded.Image; Kind.VIDEO -> Icons.Rounded.Movie; Kind.AUDIO -> Icons.Rounded.GraphicEq; Kind.DOCUMENT -> Icons.Rounded.Description; Kind.OTHER -> Icons.AutoMirrored.Rounded.InsertDriveFile }

@Composable
fun ModeScreen(nav: Nav) = Page(t("Rejimni tanlang"), nav::back) {
    @Composable fun card(tag: String, icon: androidx.compose.ui.graphics.vector.ImageVector, title: String, badge: String, text: String, color: androidx.compose.ui.graphics.Color, route: String) = Glass(glow = color, onClick = { nav.go(route) }, tag = tag) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) { DepthIcon(icon, color, 34.dp); Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge); Tag(badge, color) }
        P(text)
    }
    card("mode_quick", Icons.Rounded.Bolt, t("Tezkor"), t("Rootsiz"), t("Galereya, Android savati, ilovalar savati, yashirin papkalar va thumbnaillar. Odatda bir necha daqiqa."), C.Cyan, "quick")
    card("mode_deep", Icons.Rounded.Radar, t("Chuqur"), t("Rootsiz"), t("Tezkor rejimdagi hammasi, qo‘shimcha: kengaytmasiz fayllarni imzosidan tanish, kesh konteynerlari ichidan rasm ajratish, dublikatlar. Backup fayl yoki disk obrazini ham ochadi."), C.Violet, "deep")
    card("mode_root", Icons.Rounded.Terminal, t("Root"), t("Tajribaviy"), t("Rootli telefonlar uchun, faqat o‘qish rejimida. SD karta bloklari va galereya keshi tekshiriladi."), C.Warn, "root")
    Note(t("Android 10 va undan yangi telefonlarda ichki xotira shifrlangan va o‘chirilgan joy TRIM bilan tozalanadi. Savatdan ham o‘chirilgan faylni ichki xotiradan qaytarish odatda imkonsiz. Shuning uchun ESIMDA qolgan nusxalarni izlaydi."))
}

@Composable
fun ScanSetupScreen(vm: MainVm, nav: Nav, deep: Boolean) {
    val ctx = LocalContext.current
    var kinds by remember { mutableStateOf(setOf(Kind.IMAGE, Kind.VIDEO, Kind.AUDIO, Kind.DOCUMENT)) }
    var boxes by remember { mutableStateOf(true) }
    var dups by remember { mutableStateOf(true) }
    var all by remember { mutableStateOf(Access.allFiles(ctx)) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { all = Access.allFiles(ctx) }
    fun start(r: ScanRequest) { vm.goal = false; vm.g.jobs.startScan(r); nav.swap("progress") }
    val file = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u: Uri? -> u?.let { vm.g.importer.keep(it); start(ScanRequest(Mode.IMPORT, kinds, uri = it.toString(), name = vm.g.importer.name(it))) } }
    val tree = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { u: Uri? -> u?.let { vm.g.importer.keep(it); start(ScanRequest(Mode.FOLDER, kinds, uri = it.toString(), name = it.lastPathSegment.orEmpty())) } }
    Page(if (deep) t("Chuqur skanerlash") else t("Tezkor skanerlash"), nav::back, bottom = {
        NeonButton(t("Boshlash"), icon = Icons.Rounded.PlayArrow, enabled = kinds.isNotEmpty(), tag = "start") { start(ScanRequest(if (deep) Mode.DEEP else Mode.QUICK, kinds, boxes, dups)) }
    }) {
        H(t("Nimani qidiramiz?"))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Kind.entries.filter { it != Kind.OTHER }.forEach { k -> Pill(k.title, k in kinds, tag = "kind_${k.name}") { kinds = if (k in kinds) kinds - k else kinds + k } }
        }
        if (!all) Glass(glow = C.Warn, onClick = { nav.go("permissions") }) {
            Text(t("«Barcha fayllar» ruxsati yo‘q"), color = C.Warn, style = MaterialTheme.typography.titleSmall)
            P(t("Hozir faqat galereyadagi fayllar va Android savati ko‘rinadi. To‘liq natija uchun ruxsat bering."))
        }
        if (deep) {
            Toggle(Icons.Rounded.Inventory2, t("Kesh ichidan rasm ajratish"), t("imgcache va thumbdata fayllari ichidagi kichik nusxalar"), boxes) { boxes = it }
            Toggle(Icons.Rounded.ContentCopy, t("Dublikatlarni topish"), t("Bir xil fayllar SHA-256 bilan solishtiriladi. Biroz vaqt oladi"), dups) { dups = it }
            H(t("Boshqa manbadan"))
            RowItem(Icons.Rounded.Archive, t("Backup yoki disk obrazini tanlash"), t("ZIP, .img, .dd yoki boshqa zaxira fayli"), C.Blue, { file.launch(arrayOf("*/*")) }, "pick_file")
            RowItem(Icons.Rounded.FolderOpen, t("Bitta papkani tekshirish"), t("SD karta yoki istalgan papka"), C.Cyan, { tree.launch(null) })
            RowItem(Icons.Rounded.Terminal, t("Root tahlili"), t("Faqat rootli telefonlarda"), C.Warn, { nav.go("root") })
        } else P(t("Skanerlash vaqtida hech narsa o‘chirilmaydi va o‘zgartirilmaydi. Yangi foto yoki video olmay turing: ular o‘chirilgan ma’lumot ustiga yozilishi mumkin."))
    }
}

@Composable
fun RootScreen(vm: MainVm, nav: Nav) {
    val likely = remember { Root.likely() }
    var info by remember { mutableStateOf<Root.Info?>(null) }
    var busy by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    Page(t("Root tahlili"), nav::back, bottom = {
        val i = info
        if (i?.granted == true) NeonButton(t("Faqat o‘qish rejimida boshlash"), icon = Icons.Rounded.PlayArrow) { vm.g.jobs.startScan(ScanRequest(Mode.ROOT)); nav.swap("progress") }
        else NeonButton(t("Root mavjudligini tekshirish"), enabled = !busy, tag = "root_check") { busy = true; scope.launch { info = withContext(Dispatchers.IO) { Root.probe() }; vm.set(Prefs.ROOT, info?.granted == true); busy = false } }
    }) {
        Note(t("Bu rejim faqat o‘qiydi: diskka yozadigan birorta buyruq yo‘q. Messenjerlarning ichki bazalari va sessiyalariga kirilmaydi."))
        if (busy) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) { CircularProgressIndicator(Modifier.size(24.dp), C.Cyan); P(t("Root boshqaruvchisi oynasida ruxsat bering")) }
        val i = info
        if (i == null) {
            RowItem(if (likely) Icons.Rounded.CheckCircle else Icons.Rounded.Info, if (likely) t("Root belgilari topildi") else t("Root belgilari topilmadi"), t("Aniq bilish uchun pastdagi tugmani bosing. ESIMDA telefonni root qilmaydi."), if (likely) C.Good else C.Lilac)
        } else if (!i.granted) {
            RowItem(Icons.Rounded.Block, t("Root yo‘q"), i.error, C.DangerText)
            GhostButton(t("Rootsiz chuqur skanerlash"), icon = Icons.Rounded.Radar) { nav.go("deep") }
        } else {
            RowItem(Icons.Rounded.CheckCircle, t("Root ruxsati berildi"), "uid=0", C.Good)
            RowItem(Icons.Rounded.EnhancedEncryption, t("Ichki xotira"), if (i.encryption.isNotBlank() && i.encryption != "unencrypted") t("Shifrlangan (%s). Xom bloklarda faqat shifrlangan baytlar bor, shuning uchun ular o‘qilmaydi: vaqt ketadi, natija bo‘lmaydi.", i.encryption) else t("Shifrlash holati aniqlanmadi. Xavfsizlik uchun ichki xotira bloklari o‘qilmaydi."), C.Warn)
            if (i.blocks.isEmpty()) RowItem(Icons.Rounded.SdCard, t("SD karta topilmadi"), t("Faqat galereya keshi va savati tekshiriladi."), C.Lilac)
            i.blocks.forEach { RowItem(Icons.Rounded.SdCard, t("Tashqi xotira: %s", humanSize(it.size)), t("O‘chirilgan fayllar imzosi bo‘yicha qidiriladi"), C.Cyan) }
        }
        Muted(t("Tajribaviy rejim: rootli telefonlarning har xilligi sababli natija kafolatlanmaydi."))
    }
}

@Composable
fun ProgressScreen(vm: MainVm, nav: Nav) {
    val s by vm.scan.collectAsStateWithLifecycle()
    val x = s
    if (x == null) { Page(t("Skanerlash"), nav::back) { Empty(Icons.Rounded.Radar, t("Hozir skanerlash yo‘q"), t("Yangi skanerlashni boshlang."), t("Rejimni tanlash")) { nav.swap("mode") } }; return }
    Page(if (x.running) x.mode.title else if (x.error != null) t("Xatolik") else t("Skanerlash tugadi"), nav::back, bottom = {
        if (x.running) {
            GhostButton(t("Fonda davom ettirish"), icon = Icons.Rounded.ArrowDownward) { nav.home() }
            GhostButton(t("To‘xtatish"), icon = Icons.Rounded.Stop, color = C.DangerText, tag = "stop") { vm.g.jobs.stopScan() }
        } else {
            if (x.found > 0) NeonButton(t("Natijalarni ko‘rish"), icon = Icons.Rounded.FolderOpen, tag = "open_results") { vm.show(if (vm.goal) Filter(x.session, mine = true, since = sinceMs()) else Filter(x.session, existing = x.recoverable.isEmpty())); nav.swap("found") }
            GhostButton(if (x.found > 0) t("Bosh sahifa") else t("Boshqa rejimni tanlash"), icon = if (x.found > 0) Icons.Rounded.Home else Icons.Rounded.Radar) { if (x.found > 0) nav.home() else nav.swap("mode") }
        }
    }) {
        Box(Modifier.fillMaxWidth(), Alignment.Center) {
            MemoryCore(Modifier.widthIn(max = 300.dp), x.fraction ?: if (x.running) null else 1f, x.running) {
                x.fraction?.let { Text("${(it * 100).toInt()}%", style = MaterialTheme.typography.displaySmall) }
            }
        }
        Text(x.error ?: if (x.running) x.phase else if ((x.fraction ?: 0f) < 1f) t("To‘xtatildi. Shu paytgacha topilganlari saqlandi.") else t("Tekshiruv yakunlandi"), Modifier.fillMaxWidth().testTag("phase"), if (x.error != null) C.DangerText else C.Text, textAlign = TextAlign.Center, style = MaterialTheme.typography.titleMedium)
        if (x.running) { Bar(x.fraction); Text(x.current, Modifier.fillMaxWidth(), C.Muted, maxLines = 1, overflow = TextOverflow.StartEllipsis, style = MaterialTheme.typography.bodySmall, textAlign = TextAlign.Center) }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            listOf(Kind.IMAGE, Kind.VIDEO, Kind.AUDIO, Kind.DOCUMENT).forEach { k ->
                Column(Modifier.weight(1f).glass().padding(vertical = 12.dp), Arrangement.spacedBy(4.dp), Alignment.CenterHorizontally) { DepthIcon(k.icon, C.Lilac, 22.dp); Text(humanCount(x.recoverable[k] ?: 0), style = MaterialTheme.typography.titleLarge); Text(k.title, color = C.Muted, style = MaterialTheme.typography.labelSmall) }
            }
        }
        Muted(t("Yuqoridagi sonlar — tiklash mumkin bo‘lgan topilmalar. Jami ko‘rilgan fayllar: %s ta.", humanCount(x.found)))
        if (!x.running && x.error == null && x.recoverable.isEmpty()) Note(t("Tiklanadigan nusxa topilmadi. «Barcha fayllar» ruxsatini tekshiring, chuqur rejimni yoki eski zaxira faylini sinab ko‘ring. Google Foto va Samsung Cloud savatini ham ko‘ring: u yerda fayllar 30–60 kun turadi."), C.Warn)
    }
}
