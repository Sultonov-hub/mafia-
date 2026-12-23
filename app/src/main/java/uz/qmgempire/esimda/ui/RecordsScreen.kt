package uz.qmgempire.esimda.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.CallMade
import androidx.compose.material.icons.automirrored.rounded.CallMissed
import androidx.compose.material.icons.automirrored.rounded.CallReceived
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import java.io.ByteArrayOutputStream
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.*
import uz.qmgempire.esimda.records.RecordsRepo
import uz.qmgempire.esimda.scan.Access

@Composable
fun PasswordDialog(title: String, text: String, onDone: (String?) -> Unit) {
    var p by remember { mutableStateOf("") }
    AlertDialog({ onDone(null) }, { TextButton({ onDone(p) }, enabled = p.length >= 6) { Text(t("Davom etish")) } }, dismissButton = { TextButton({ onDone(null) }) { Text(t("Bekor")) } }, title = { Text(title) }, containerColor = C.High, text = {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) { Text(text, color = C.Muted); OutlinedTextField(p, { p = it }, singleLine = true, label = { Text(t("Parol (kamida 6 belgi)")) }, visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password)) }
    })
}

@Composable
fun RecordsScreen(vm: MainVm, nav: Nav, k: RecKind) {
    val ctx = LocalContext.current
    val repo = vm.g.records
    val scope = rememberCoroutineScope()
    var allowed by remember { mutableStateOf(repo.allowed(k)) }
    var view by remember { mutableStateOf<RecordsRepo.View?>(null) }
    var tab by remember { mutableIntStateOf(0) }
    var sel by remember { mutableStateOf(emptySet<String>()) }
    var message by remember { mutableStateOf<Pair<String, Boolean>?>(null) }
    var menu by remember { mutableStateOf(false) }
    var askOut by remember { mutableStateOf(false) }
    var askIn by remember { mutableStateOf<ByteArray?>(null) }
    var password by remember { mutableStateOf("") }
    fun work(body: suspend () -> Pair<String, Boolean>?) { scope.launch { message = runCatching { body() }.getOrElse { (it.message ?: t("Xatolik yuz berdi")) to false }; view = runCatching { repo.load(k) }.getOrNull() } }
    fun reload() { allowed = repo.allowed(k); if (allowed) work { message } }
    val ask = rememberAsk { reload() }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { reload() }

    suspend fun write(u: Uri, data: ByteArray) = withContext(Dispatchers.IO) { (ctx.contentResolver.openOutputStream(u, "wt") ?: error(t("Faylga yozib bo‘lmadi"))).use { it.write(data) } }
    fun all() = view?.let { Records.merge(it.current, it.missing + it.synced) }.orEmpty()
    val plain = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument(if (k == RecKind.CONTACT) "text/x-vcard" else "text/xml")) { u -> u?.let { work { val l = all(); write(it, (if (k == RecKind.CONTACT) Records.toVCard(l) else Records.toXml(l)).toByteArray()); t("%d ta yozuv saqlandi", l.size) to true } } }
    val sealed = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { u -> u?.let { work { val l = all(); val b = ByteArrayOutputStream().also { o -> Records.write(l, o) }.toByteArray(); write(it, withContext(Dispatchers.Default) { Vault.seal(b, password.toCharArray()) }); password = ""; t("%d ta yozuv parol bilan yopib saqlandi. Parolni unutmang: uni tiklab bo‘lmaydi.", l.size) to true } } }
    suspend fun take(list: List<Rec>): Pair<String, Boolean> { if (list.isEmpty()) error(t("Bu faylda yozuv topilmadi. .vcf, SMS Backup & Restore .xml yoki .esimda fayl tanlang.")); val n = repo.addToArchive(list); return t("Arxivga qo‘shildi: %s", n.entries.joinToString { "${it.key.title} ${it.value}" }) to true }
    val open = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { u -> u?.let { work {
        val b = withContext(Dispatchers.IO) { ctx.contentResolver.openInputStream(it)!!.use { s -> s.readBytes() } }
        if (Vault.isSealed(b)) { askIn = b; null } else { val s = b.decodeToString(); take(withContext(Dispatchers.Default) { if ("BEGIN:VCARD" in s.take(4000).uppercase()) Records.fromVCard(s) else Records.fromXml(s) }) }
    } } }
    if (askOut) PasswordDialog(t("Himoyalangan nusxa"), t("Fayl shu parol bilan AES-256 orqali shifrlanadi.")) { p -> askOut = false; if (p != null) { password = p; sealed.launch("esimda-${k.name.lowercase()}.esimda") } }
    askIn?.let { b -> PasswordDialog(t("Himoyalangan fayl"), t("Faylni yaratganda qo‘ygan parolingizni kiriting.")) { p -> askIn = null; if (p != null) work { take(Records.read(withContext(Dispatchers.Default) { runCatching { Vault.open(b, p.toCharArray()) }.getOrElse { error(t("Parol noto‘g‘ri yoki fayl buzilgan")) } }.inputStream())) } } }

    if (!allowed) {
        Page(k.title, nav::back) {
            Empty(when (k) { RecKind.SMS -> Icons.Rounded.Sms; RecKind.CONTACT -> Icons.Rounded.Contacts; RecKind.CALL -> Icons.Rounded.Call }, t("Ruxsat kerak"), when (k) {
                RecKind.SMS -> t("ESIMDA SMS’larni arxivlaydi va keyin o‘chirilganini topib beradi. SMS kodlar hech qayerga yuborilmaydi."); RecKind.CONTACT -> t("Kontaktlarni arxivlash, o‘chirilganini topish va qaytarish uchun."); RecKind.CALL -> t("Qo‘ng‘iroqlar tarixini arxivlash va qaytarish uchun.") }, t("Ruxsat berish")) { ask(listOfNotNull(repo.readPermission(k), repo.writePermission(k))) }
            if (k != RecKind.CONTACT && android.os.Build.VERSION.SDK_INT >= 33) Note(t("Oyna chiqmasa: Sozlamalar → Ilovalar → ESIMDA → ⋮ → «Cheklangan sozlamalarga ruxsat berish»."))
        }
        return
    }
    val v = view
    val gone = v?.let { it.synced + it.missing }.orEmpty()
    val rows = if (tab == 0) gone else v?.current.orEmpty()
    Page(k.title, nav::back, scroll = false, actions = {
        IconButton({ menu = true }, Modifier.testTag("records_menu")) { Icon(Icons.Rounded.MoreVert, t("Amallar")) }
        DropdownMenu(menu, { menu = false }, containerColor = C.High) {
            DropdownMenuItem({ Text(if (k == RecKind.CONTACT) t("Eksport: .vcf") else t("Eksport: .xml")) }, { menu = false; plain.launch("esimda-${k.name.lowercase()}." + if (k == RecKind.CONTACT) "vcf" else "xml") })
            DropdownMenuItem({ Text(t("Parolli eksport: .esimda")) }, { menu = false; askOut = true })
            DropdownMenuItem({ Text(t("Zaxira fayldan qo‘shish")) }, { menu = false; open.launch(arrayOf("*/*")) })
        }
    }, bottom = {
        if (sel.isNotEmpty() && k != RecKind.SMS) NeonButton(t("Telefonga qaytarish (%d)", sel.size), icon = Icons.Rounded.Restore, tag = "restore") {
            val w = repo.writePermission(k)!!
            if (!Access.has(ctx, w)) ask(listOf(w)) else work { val pick = gone.filter { it.key in sel }; val n = repo.restore(pick); sel = emptySet(); t("%d ta yozuv qaytarildi", n) to (n == pick.size) }
        } else NeonButton(if ((v?.archived ?: 0) == 0) t("Arxiv yaratish") else t("Arxivni yangilash"), icon = Icons.Rounded.Inventory2, enabled = v != null, tag = "snapshot") { work { val n = repo.snapshot(k); t("Arxivda %d ta yozuv bor", n) to true } }
    }) {
        Column(Modifier.padding(horizontal = 20.dp), Arrangement.spacedBy(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Pill(t("O‘chirilgan · %s", humanCount(gone.size)), tab == 0, tag = "tab_gone") { tab = 0 }; Pill(t("Telefonda · %s", humanCount(v?.current?.size ?: 0)), tab == 1, tag = "tab_now") { tab = 1; sel = emptySet() } }
            message?.let { Note(it.first, if (it.second) C.Good else C.DangerText) }
            if (v != null) Muted(if (v.archived == 0) t("Hali arxiv yo‘q") else t("Arxiv: %s ta yozuv, %s", humanCount(v.archived), date(v.archivedAt, true)))
        }
        LazyColumn(Modifier.weight(1f).testTag("records"), contentPadding = PaddingValues(20.dp, 0.dp, 20.dp, 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (v == null) item { CircularProgressIndicator(color = C.Cyan) }
            else if (rows.isEmpty()) item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    if (tab == 1) P(t("Telefonda yozuv yo‘q."))
                    else if (v.archived == 0) Note(t("Android o‘chirilgan yozuvlarni ilovalarga bermaydi. Hozir arxiv yarating: keyin biror yozuv o‘chsa, ESIMDA solishtirib topadi. Eski zaxirangiz bo‘lsa, uni ⋮ menyusidan qo‘shing."))
                    else P(t("Arxivdagi hamma yozuv telefonda bor. O‘chirilgani topilmadi."))
                }
            }
            if (tab == 0 && rows.isNotEmpty() && k == RecKind.SMS) item { Note(t("SMS’ni telefon xotirasiga faqat asosiy SMS ilovasi yoza oladi. ⋮ → Eksport orqali .xml oling va «SMS Backup & Restore» ilovasida tiklang.")) }
            itemsIndexed(rows, key = { i, r -> "$i${r.key}" }) { _, r ->
                val color = if (tab == 0) C.Warn else C.Lilac
                RowItem(when { r.kind == RecKind.SMS -> Icons.Rounded.Sms; r.kind == RecKind.CONTACT -> Icons.Rounded.Person; r.type == 2 -> Icons.AutoMirrored.Rounded.CallMade; r.type == 3 || r.type == 5 -> Icons.AutoMirrored.Rounded.CallMissed; else -> Icons.AutoMirrored.Rounded.CallReceived },
                    r.name.ifBlank { r.number.ifBlank { t("Yashirin raqam") } }, when (r.kind) {
                        RecKind.SMS -> date(r.date, true) + "\n" + r.text
                        RecKind.CONTACT -> listOf(r.number, r.text).filter(String::isNotBlank).joinToString("\n")
                        RecKind.CALL -> (if (r.name.isNotBlank()) r.number + " · " else "") + date(r.date, true) + (if (r.duration > 0) " · %d:%02d".format(r.duration / 60, r.duration % 60) else "")
                    }, color, onClick = if (tab == 0 && k != RecKind.SMS) ({ sel = if (r.key in sel) sel - r.key else sel + r.key }) else null, tag = "record") {
                    if (tab == 0 && k != RecKind.SMS) Checkbox(r.key in sel, { sel = if (r.key in sel) sel - r.key else sel + r.key }, colors = CheckboxDefaults.colors(checkedColor = C.Violet))
                }
            }
        }
    }
}
