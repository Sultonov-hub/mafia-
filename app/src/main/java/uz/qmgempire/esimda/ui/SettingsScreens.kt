package uz.qmgempire.esimda.ui

import android.app.KeyguardManager
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.BuildConfig
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.RecKind
import uz.qmgempire.esimda.core.humanSize
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.Prefs
import uz.qmgempire.esimda.data.Settings

@Composable
fun SettingsScreen(vm: MainVm, nav: Nav) {
    val s = vm.settings.collectAsStateWithLifecycle().value ?: Settings()
    val tree = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocumentTree()) { u -> if (u != null) { runCatching { vm.g.app.contentResolver.takePersistableUriPermission(u, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION) }; vm.set(Prefs.DEST, u.toString()) } }
    Page(t("Sozlamalar"), nav::back) {
        H(t("Tiklash"))
        RowItem(Icons.Rounded.Folder, t("Saqlash joyi"), s.destination?.let { Uri.parse(it).lastPathSegment } ?: t("Galereyadagi ESIMDA papkasi"), C.Cyan, { tree.launch(null) })
        if (s.destination != null) GhostButton(t("Odatdagi joyga qaytarish"), icon = Icons.AutoMirrored.Rounded.Undo) { vm.set(Prefs.DEST, null) }
        Toggle(Icons.Rounded.Schedule, t("Kundalik arxiv"), t("SMS, kontakt va qo‘ng‘iroqlar kuniga bir marta shifrlangan arxivga qo‘shiladi. Faqat ruxsat berilganlari."), s.autoSnapshot, "auto") { vm.set(Prefs.AUTO, it); vm.g.jobs.autoSnapshot(it) }
        H(t("Ko‘rinish"))
        Toggle(Icons.Rounded.Animation, t("Animatsiyalar"), t("O‘chirilsa, telefon yengilroq ishlaydi va batareya tejaladi."), s.animations, "motion") { vm.set(Prefs.ANIMATIONS, it) }
        H(t("Boshqa"))
        RowItem(Icons.Rounded.Key, t("Ruxsatlar"), t("Berilgan ruxsatlarni ko‘rish va o‘zgartirish"), onClick = { nav.go("permissions") })
        RowItem(Icons.Rounded.Shield, t("Xavfsizlik markazi"), t("Qulf, ekran himoyasi, ma’lumotlarni o‘chirish"), C.Good, { nav.go("security") })
        RowItem(Icons.Rounded.PrivacyTip, t("Maxfiylik siyosati"), onClick = { nav.go("privacy") })
        RowItem(Icons.Rounded.Info, t("ESIMDA haqida"), "v${BuildConfig.VERSION_NAME}", C.Blue, { nav.go("about") }, "about")
    }
}

@Composable
fun SecurityScreen(vm: MainVm, nav: Nav) {
    val ctx = LocalContext.current
    val s = vm.settings.collectAsStateWithLifecycle().value ?: Settings()
    val scope = rememberCoroutineScope()
    val info = remember { ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_PERMISSIONS) }
    val internet = info.requestedPermissions.orEmpty().contains(android.Manifest.permission.INTERNET)
    var tick by remember { mutableIntStateOf(0) }
    var note by remember { mutableStateOf<String?>(null) }
    var sure by remember { mutableStateOf<Triple<String, String, suspend () -> Unit>?>(null) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { tick++ }
    val cache = remember(tick) { File(ctx.cacheDir, "preview").walk().filter { it.isFile }.sumOf { it.length() } + File(ctx.cacheDir, "import").walk().filter { it.isFile }.sumOf { it.length() } }
    val archive = remember(tick) { vm.g.records.archiveSize() }
    sure?.let { (title, text, act) -> AlertDialog({ sure = null }, { TextButton({ sure = null; scope.launch { withContext(Dispatchers.IO) { act() }; note = t("O‘chirildi"); tick++ } }) { Text(t("O‘chirish"), color = C.DangerText) } }, dismissButton = { TextButton({ sure = null }) { Text(t("Bekor")) } }, title = { Text(title) }, text = { Text(text, color = C.Muted) }, containerColor = C.High) }
    Page(t("Xavfsizlik markazi"), nav::back) {
        note?.let { Note(it, C.Good) }
        RowItem(if (internet) Icons.Rounded.CloudQueue else Icons.Rounded.CloudOff, if (internet) t("Internet ruxsati bor") else t("Internet ruxsati yo‘q"), if (internet) t("Bu nusxa o‘zgartirilgan bo‘lishi mumkin") else t("Ilova ma’lumotni tashqariga yubora olmaydi. Bu tizim darajasida tekshirildi."), if (internet) C.DangerText else C.Good)
        H(t("Himoya"))
        Toggle(Icons.Rounded.Lock, t("Ilova qulfi"), t("Ochishda telefon paroli yoki barmoq izi so‘raladi."), s.appLock, "lock") { on ->
            if (on && !ctx.getSystemService(KeyguardManager::class.java).isDeviceSecure) note = t("Avval telefonning o‘ziga parol yoki PIN qo‘ying.") else vm.set(Prefs.LOCK, on)
        }
        Toggle(Icons.Rounded.VisibilityOff, t("Ekranni yashirish"), t("Skrinshot olib bo‘lmaydi, oxirgi ilovalar oynasida mazmun ko‘rinmaydi."), s.secureScreen, "secure") { vm.set(Prefs.SECURE, it) }
        RowItem(Icons.Rounded.Key, t("Ruxsatlarni boshqarish"), t("Tizim sozlamalarida ochiladi. Istalganini bekor qilish mumkin."), C.Cyan, { ctx.appSettings() })
        H(t("Ilovadagi ma’lumotlar"))
        RowItem(Icons.Rounded.EnhancedEncryption, t("Shifrlangan arxiv: %s", humanSize(archive)), t("SMS, kontakt va qo‘ng‘iroqlar. O‘chirish uchun bosing."), C.Violet, if (archive == 0L) null else ({ sure = Triple(t("Arxiv o‘chirilsinmi?"), t("Telefondan o‘chirilgan, lekin arxivda saqlangan yozuvlar butunlay yo‘qoladi."), { RecKind.entries.forEach(vm.g.records::dropArchive) }) }))
        RowItem(Icons.Rounded.Forum, t("Import qilingan suhbatlar"), t("Telegram, Instagram, WhatsApp. O‘chirish uchun bosing."), C.Blue, { sure = Triple(t("Suhbatlar o‘chirilsinmi?"), t("Asl eksport faylingizga tegilmaydi, uni qayta import qilish mumkin."), { vm.g.db.openHelper.writableDatabase.apply { execSQL("DELETE FROM messages"); execSQL("DELETE FROM chats") }; vm.g.db.invalidationTracker.refreshAsync() }) })
        RowItem(Icons.Rounded.CleaningServices, t("Vaqtinchalik nusxalar: %s", humanSize(cache)), t("Ko‘rish uchun ochilgan fayllar nusxasi. Tozalash uchun bosing."), C.Lilac, { scope.launch { withContext(Dispatchers.IO) { File(ctx.cacheDir, "preview").deleteRecursively(); File(ctx.cacheDir, "import").deleteRecursively() }; note = t("Tozalandi"); tick++ } })
        Note(t("ESIMDA login, parol yoki SMS kod so‘ramaydi. Kimdir shu nom bilan kod so‘rasa, bu firibgarlik."), C.Warn)
    }
}

@Composable
fun AboutScreen(vm: MainVm, nav: Nav) = Page(t("ESIMDA haqida"), nav::back) {
    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        MemoryCore(Modifier.widthIn(max = 220.dp))
        Text("ESIMDA", style = MaterialTheme.typography.displaySmall)
        Text(t("Raqamli xotirangiz yana siz bilan!"), color = C.Cyan, textAlign = TextAlign.Center)
        Muted(t("Versiya %s", BuildConfig.VERSION_NAME))
    }
    Glass { Text(t("Nimani qila oladi"), style = MaterialTheme.typography.titleMedium); listOf(t("Savat, yashirin papka, thumbnail va kesh nusxalarini topish"), t("ZIP zaxira va disk obrazi ichidan fayl ajratish"), t("O‘chirilgan kontakt, SMS va qo‘ng‘iroqni arxiv bilan solishtirib topish"), t("Telegram, Instagram va WhatsApp eksportini ochish")).forEach { P("• $it", C.Text) } }
    Glass(glow = C.Warn) { Text(t("Nimani qila olmaydi"), style = MaterialTheme.typography.titleMedium); listOf(t("Ichki xotiradan butunlay o‘chirilgan faylni qaytarish: Android uni shifrlaydi va joyini tozalaydi"), t("Ustidan yozilgan ma’lumotni tiklash"), t("Ijtimoiy tarmoq serveridagi o‘chirilgan xabarni olish")).forEach { P("• $it", C.Text) } }
    Glass { Text("QMG EMPIRE", style = MaterialTheme.typography.titleMedium); P("Powered by AI"); Muted(t("Ochiq kutubxonalar: AndroidX, Kotlin, Coil, Apache Commons Compress, Gson (Apache 2.0); Google ML Kit. Shriftlar: Manrope, Chakra Petch (SIL OFL 1.1).")) }
    GhostButton(t("Maxfiylik siyosati"), icon = Icons.Rounded.PrivacyTip) { nav.go("privacy") }
}
