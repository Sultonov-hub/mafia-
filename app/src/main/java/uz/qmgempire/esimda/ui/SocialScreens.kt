package uz.qmgempire.esimda.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.*
import uz.qmgempire.esimda.scan.Access
import uz.qmgempire.esimda.scan.ImportResult

@Composable
fun SocialScreen(vm: MainVm, nav: Nav, p: Platform) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val scope = rememberCoroutineScope()
    val chats by remember { vm.g.dao.chats(p) }.collectAsStateWithLifecycle(emptyList())
    val last by vm.last.collectAsStateWithLifecycle()
    var busy by remember { mutableStateOf(false) }
    var done by remember { mutableStateOf<ImportResult?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    fun run(u: Uri, tree: Boolean) { busy = true; error = null; done = null; scope.launch { runCatching { vm.g.importer.social(u, tree, p) }.onSuccess { done = it }.onFailure { error = it.message ?: t("Faylni o‘qib bo‘lmadi") }; busy = false } }
    val file = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { it?.let { u -> run(u, false) } }
    val tree = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { it?.let { u -> run(u, true) } }
    val backups by produceState(emptyList<File>()) {
        if (p == Platform.WHATSAPP) value = withContext(Dispatchers.IO) { Access.volumes(ctx).flatMap { r -> listOf("Android/media/com.whatsapp/WhatsApp/Databases", "WhatsApp/Databases", "Android/media/com.whatsapp.w4b/WhatsApp Business/Databases").flatMap { File(r, it).listFiles()?.toList().orEmpty() } }.filter { it.name.startsWith("msgstore") }.sortedByDescending { it.lastModified() } }
    }
    Page(p.title, nav::back) {
        Glass(glow = C.Blue) {
            Text(t("Eksportni qanday olish kerak"), style = MaterialTheme.typography.titleMedium)
            when (p) {
                Platform.TELEGRAM -> listOf(t("Kompyuterda Telegram Desktop’ni oching"), t("Sozlamalar → Kengaytirilgan → Telegram ma’lumotlarini eksport qilish"), t("Format: JSON (yoki HTML). Rasm va videolarni ham belgilang"), t("Chiqqan papkani telefonga ko‘chiring yoki ZIP qiling"))
                Platform.INSTAGRAM -> listOf(t("Instagram → Hisoblar markazi → Ma’lumot va ruxsatlar"), t("Ma’lumotlaringizni yuklab olish → Qurilmaga eksport"), t("Format: JSON. HTML bo‘lsa faqat rasm va videolar ochiladi, xabarlar emas"), t("Tayyor bo‘lgan ZIP faylni yuklab oling"))
                Platform.WHATSAPP -> listOf(t("Kerakli suhbatni oching"), t("⋮ → Yana → Chatni eksport qilish → Media bilan"), t("ZIP faylni «Fayllar»ga saqlang va shu yerda tanlang"))
            }.forEachIndexed { i, x -> P("${i + 1}. $x", C.Text) }
        }
        NeonButton(t("Eksport faylini tanlash (ZIP)"), icon = Icons.Rounded.Archive, enabled = !busy, tag = "import_file") { file.launch(arrayOf("application/zip", "application/x-zip-compressed", "application/octet-stream", "text/plain")) }
        if (p != Platform.WHATSAPP) GhostButton(t("Ochilgan papkani tanlash"), icon = Icons.Rounded.FolderOpen, enabled = !busy) { tree.launch(null) }
        if (busy) Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) { CircularProgressIndicator(Modifier.size(24.dp), C.Cyan); P(t("Arxiv o‘qilmoqda. Katta eksport bir necha daqiqa oladi")) }
        error?.let { Note(it, C.DangerText) }
        done?.let { r ->
            Note(t("%d ta suhbat va %d ta xabar ochildi. Media fayllar: %d ta.", r.chats, r.messages, r.mediaFiles), C.Good)
            if (r.mediaFiles > 0) GhostButton(t("Media fayllar tekshiruvini ko‘rish"), icon = Icons.Rounded.PermMedia) { nav.go("progress") }
        }
        if (chats.isNotEmpty()) H(t("Suhbatlar · %d", chats.size))
        chats.take(300).forEach { c -> RowItem(Icons.Rounded.Forum, c.title, t("%s ta xabar · oxirgisi %s", humanCount(c.count), date(c.lastAt)), C.Blue, { nav.go("chat/${c.id}") }, "chat") }
        H(t("Telefondagi fayllar"))
        last?.let { s -> RowItem(Icons.Rounded.PermMedia, t("%s media fayllari", p.title), t("Oxirgi skanerlashdan: ilova papkalarida qolgan rasm, video va ovozlar"), C.Violet, { vm.show(Filter(s.id, app = p.title, existing = true)); nav.go("found") }) }
            ?: RowItem(Icons.Rounded.Radar, t("Telefonni skanerlash"), t("%s papkasida qolgan rasm va videolarni topadi", p.title), C.Violet, { nav.go("quick") })
        if (p == Platform.WHATSAPP) backups.firstOrNull()?.let { b ->
            RowItem(Icons.Rounded.EnhancedEncryption, t("Lokal zaxira topildi: %d ta", backups.size), t("Eng yangisi %s, %s. U shifrlangan, faqat WhatsApp ochadi: ilovani qayta o‘rnatib, shu raqam bilan kiring va «Tiklash»ni bosing. Avval bu papkadan nusxa olib qo‘ying.", date(b.lastModified(), true), humanSize(b.length())), C.Good)
        }
        Note(when (p) {
            Platform.TELEGRAM -> t("Serverdan o‘chirilgan xabarni hech qaysi ilova qaytara olmaydi. Bu yerda faqat siz eksport qilgan yoki telefonga yuklangan narsalar ko‘rinadi.")
            Platform.INSTAGRAM -> t("Yaqinda o‘chirilgan post va storilarni Instagram’ning o‘zidan qaytaring: Faolligingiz → Yaqinda o‘chirilganlar (30 kun ichida).")
            Platform.WHATSAPP -> t("O‘chirilgan xabar faqat WhatsApp zaxirasida bo‘lsagina qaytadi. ESIMDA shifrlashni chetlab o‘tmaydi.")
        }, C.Warn)
    }
}

@Composable
fun ChatScreen(vm: MainVm, nav: Nav, id: Long) {
    val chat by remember { vm.g.dao.chat(id) }.collectAsStateWithLifecycle(null)
    var q by remember { mutableStateOf("") }
    var n by remember { mutableIntStateOf(200) }
    val list by remember(q, n) { vm.g.dao.messages(id, q, n) }.collectAsStateWithLifecycle(emptyList())
    Page(chat?.title.orEmpty(), nav::back, scroll = false) {
        OutlinedTextField(q, { q = it; n = 200 }, Modifier.fillMaxWidth().padding(horizontal = 20.dp), singleLine = true, shape = RoundedCornerShape(14.dp), placeholder = { Text(t("Suhbatdan qidirish"), color = C.Muted) }, leadingIcon = { Icon(Icons.Rounded.Search, null) })
        LazyColumn(Modifier.weight(1f).testTag("messages"), contentPadding = PaddingValues(20.dp, 0.dp, 20.dp, 20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(list, key = { it.id }) { m ->
                Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(14.dp), C.Line).padding(12.dp), Arrangement.spacedBy(4.dp)) {
                    Row { Text(m.sender, Modifier.weight(1f), C.Lilac, style = MaterialTheme.typography.labelMedium); Text(date(m.time, true), color = C.Muted, style = MaterialTheme.typography.labelSmall) }
                    if (m.text.isNotBlank()) Text(m.text, style = MaterialTheme.typography.bodyMedium)
                    if (m.media.isNotBlank()) {
                        val type = FileType.ofName(m.media)
                        if (m.scheme != null && type?.kind == Kind.IMAGE) Thumb(m, Kind.IMAGE, Modifier.fillMaxWidth().heightIn(max = 220.dp).aspectRatio(1.4f).clip(RoundedCornerShape(10.dp)))
                        else Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) { Icon(type?.kind?.icon ?: Icons.Rounded.AttachFile, null, Modifier.size(18.dp), C.Muted); Muted(if (m.scheme == null) t("%s (eksportda fayl yo‘q)", m.media) else m.media) }
                    }
                }
            }
            if (list.size >= n) item { GhostButton(t("Eskiroq xabarlar")) { n += 400 } }
        }
    }
}
