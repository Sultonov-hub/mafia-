package uz.qmgempire.esimda.ui

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Rule
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import uz.qmgempire.esimda.BuildConfig
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.Prefs
import uz.qmgempire.esimda.scan.Access

@Composable
fun SplashScreen(vm: MainVm, nav: Nav) {
    val motion = LocalMotion.current
    val s by vm.settings.collectAsState()
    var shown by remember { mutableStateOf(!motion) }
    val a by androidx.compose.animation.core.animateFloatAsState(if (shown) 1f else 0f, androidx.compose.animation.core.tween(700), label = "splash")
    LaunchedEffect(Unit) {
        shown = true
        delay(if (motion) 1500 else 300)
        nav.swap(if (s?.onboarded != true) "welcome" else if (s?.privacy != true) "privacy" else "home")
    }
    Column(Modifier.fillMaxSize().backdrop().safeDrawingPadding().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Spacer(Modifier.weight(1f))
        MemoryCore(Modifier.widthIn(max = 300.dp).alpha(a), busy = true)
        Text("ESIMDA", Modifier.alpha(a), style = MaterialTheme.typography.displaySmall)
        Text(t("Raqamli xotirangiz yana siz bilan!"), Modifier.alpha(a).padding(top = 8.dp), color = C.Cyan, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center)
        Spacer(Modifier.weight(1.2f))
        Text("QMG EMPIRE", style = MaterialTheme.typography.titleMedium)
        Muted("Powered by AI")
    }
}

@Composable
fun WelcomeScreen(nav: Nav) {
    data class Card(val icon: ImageVector, val title: String, val text: String, val points: List<String>)
    val cards = listOf(
        Card(Icons.Rounded.Restore, t("Yo‘qolganini izlab topadi"), t("ESIMDA telefoningizda hali saqlanib turgan nusxalarni qidiradi."), listOf(t("Savatdagi va yashirin papkalardagi fayllar"), t("Kesh ichidagi rasm nusxalari"), t("Telegram, Instagram va WhatsApp zaxiralari"))),
        Card(Icons.AutoMirrored.Rounded.Rule, t("Ochig‘ini aytadi"), t("Har bir topilma yonida qayerdan olingani va qanchalik ishonchli ekani yoziladi."), listOf(t("Butunlay o‘chirilgan va ustidan yozilgan faylni hech qaysi ilova qaytara olmaydi"), t("Thumbnail hech qachon original deb ko‘rsatilmaydi"), t("Ijtimoiy tarmoq serveridagi xabar tiklanmaydi"))),
        Card(Icons.Rounded.CloudOff, t("Hammasi telefonda qoladi"), t("Ilovada internet ruxsati umuman yo‘q, shuning uchun ma’lumotingiz tashqariga chiqa olmaydi."), listOf(t("Hech narsa o‘chirilmaydi, faqat nusxa olinadi"), t("Login va parol so‘ralmaydi"), t("Faqat o‘z telefoningizda yoki egasining roziligi bilan ishlating"))),
    )
    val pager = rememberPagerState { cards.size }
    val scope = rememberCoroutineScope()
    Column(Modifier.fillMaxSize().backdrop().safeDrawingPadding().padding(vertical = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        HorizontalPager(pager, Modifier.weight(1f)) { i ->
            val c = cards[i]
            Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 28.dp), Arrangement.spacedBy(14.dp, Alignment.CenterVertically)) {
                DepthIcon(c.icon, if (i == 1) C.Blue else C.Violet, 72.dp)
                Text(c.title, style = MaterialTheme.typography.headlineMedium)
                Text(c.text, color = C.Muted, style = MaterialTheme.typography.bodyLarge)
                c.points.forEach { Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) { Icon(if (i == 1) Icons.Rounded.Info else Icons.Rounded.CheckCircle, null, Modifier.size(20.dp), C.Cyan); Text(it, style = MaterialTheme.typography.bodyMedium) } }
            }
        }
        Row(Modifier.padding(16.dp), Arrangement.spacedBy(8.dp)) { cards.indices.forEach { Box(Modifier.size(if (it == pager.currentPage) 24.dp else 8.dp, 8.dp).clip(CircleShape).background(if (it == pager.currentPage) C.Cyan else C.Line)) } }
        Column(Modifier.widthIn(max = 520.dp).padding(horizontal = 24.dp)) {
            NeonButton(if (pager.currentPage < 2) t("Keyingisi") else t("Boshlash"), tag = "next") { if (pager.currentPage < 2) scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } else nav.go("privacy") }
        }
    }
}

@Composable
fun PrivacyScreen(vm: MainVm, nav: Nav) {
    val s by vm.settings.collectAsState()
    val first = s?.privacy != true
    Page(t("Maxfiylik siyosati"), if (first) null else nav::back, bottom = if (first) ({
        NeonButton(t("Tushundim va roziman"), tag = "accept") { vm.set(Prefs.PRIVACY, true); vm.set(Prefs.ONBOARDED, true); nav.go("permissions") }
    }) else null) {
        listOf(
            t("Internet yo‘q") to t("ESIMDA’da internetga chiqish ruxsati yo‘q. Fayl, xabar, kontakt yoki statistika hech qayerga yuborilmaydi."),
            t("Nima o‘qiladi") to t("Faqat siz ruxsat bergan narsalar: fayllar, SMS, kontaktlar, qo‘ng‘iroqlar tarixi va siz tanlagan zaxira fayllari. Har bir ruxsat ixtiyoriy va istalgan payt bekor qilinadi."),
            t("Nima saqlanadi") to t("Topilgan fayllar ro‘yxati, import qilingan suhbatlar va siz yaratgan SMS/kontakt/qo‘ng‘iroq arxivi ilovaning yopiq xotirasida turadi. Arxiv AES-256 bilan shifrlanadi. Ularni «Xavfsizlik» bo‘limida o‘chirish mumkin. Ilova o‘chirilsa, hammasi u bilan birga ketadi."),
            t("Nima qilinmaydi") to t("Original fayl o‘zgartirilmaydi va o‘chirilmaydi. Akkauntlarga kirilmaydi, SMS kodlar yig‘ilmaydi, shifrlash chetlab o‘tilmaydi, parollar saqlanmaydi."),
            t("Kimning telefoni") to t("Ilovani faqat o‘z telefoningizda yoki egasi aniq rozi bo‘lgan telefonda ishlating. Boshqa odamning ma’lumotini yashirincha ko‘rish qonunga zid."),
            t("Rasm tahlili") to t("Rasmlarni guruhlash telefonning o‘zidagi model bilan bajariladi va rasm telefondan chiqmaydi."),
        ).forEach { (a, b) -> Glass { Text(a, style = MaterialTheme.typography.titleMedium); P(b) } }
    }
}

fun android.content.Context.appSettings() = startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))

@androidx.annotation.RequiresApi(30)
fun android.content.Context.askAllFiles() {
    val own = Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:$packageName")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    runCatching { startActivity(own) }.onFailure { runCatching { startActivity(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.onFailure { appSettings() } }
}

/** Ruxsat so'raydi; tizim boshqa so'ramayotgan bo'lsa, sozlamalarni ochadi. */
@Composable
fun rememberAsk(onResult: () -> Unit): (List<String>) -> Unit {
    val ctx = LocalContext.current
    var asked by remember { mutableStateOf(emptyList<String>()) }
    var since by remember { mutableLongStateOf(0L) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { r ->
        val refused = r.isNotEmpty() && r.values.none { it }
        // Oyna ko'rsatilmasdan darhol rad etilsa — «boshqa so'ralmasin» holati
        if (refused && System.currentTimeMillis() - since < 400 && asked.none { (ctx as? Activity)?.shouldShowRequestPermissionRationale(it) == true }) ctx.appSettings()
        onResult()
    }
    return { p -> asked = p; since = System.currentTimeMillis(); launcher.launch(p.toTypedArray()) }
}

@Composable
fun PermissionScreen(vm: MainVm, nav: Nav) {
    val ctx = LocalContext.current
    var tick by remember { mutableIntStateOf(0) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { tick++ }
    val ask = rememberAsk { tick++ }
    data class Item(val icon: ImageVector, val title: String, val why: String, val ok: Boolean, val request: () -> Unit)
    val items = remember(tick) {
        fun perm(icon: ImageVector, title: String, why: String, vararg p: String) = Item(icon, title, why, p.all { Access.has(ctx, it) }) { ask(p.toList()) }
        buildList {
            add(Item(Icons.Rounded.FolderOpen, t("Barcha fayllar"), t("Savat, yashirin papka va thumbnaillarni ko‘rish uchun. Eng muhim ruxsat shu."), Access.allFiles(ctx)) {
                if (Build.VERSION.SDK_INT >= 30) ctx.askAllFiles() else ask(listOf(Manifest.permission.READ_EXTERNAL_STORAGE, Manifest.permission.WRITE_EXTERNAL_STORAGE))
            })
            if (Build.VERSION.SDK_INT >= 30 && !Access.allFiles(ctx)) {
                val media = if (Build.VERSION.SDK_INT >= 33) listOf(Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO, Manifest.permission.READ_MEDIA_AUDIO) else listOf(Manifest.permission.READ_EXTERNAL_STORAGE)
                add(Item(Icons.Rounded.PhotoLibrary, t("Faqat galereya"), t("Yuqoridagi ruxsatni bermoqchi bo‘lmasangiz. Unda faqat galereya va Android savati tekshiriladi."), Access.anyMedia(ctx)) { ask(media) })
            }
            add(perm(Icons.Rounded.Contacts, t("Kontaktlar"), t("Kontaktlarni arxivlash, o‘chirilganini topish va qaytarish uchun."), Manifest.permission.READ_CONTACTS, Manifest.permission.WRITE_CONTACTS))
            val full = Access.declared(ctx, Manifest.permission.READ_SMS)
            if (full) add(perm(Icons.Rounded.Sms, t("SMS"), t("SMS’larni arxivlash va keyin o‘chirilganini topish uchun. Faqat o‘qiladi."), Manifest.permission.READ_SMS))
            if (full) add(perm(Icons.Rounded.Call, t("Qo‘ng‘iroqlar tarixi"), t("Qo‘ng‘iroqlar tarixini arxivlash va qaytarish uchun."), Manifest.permission.READ_CALL_LOG, Manifest.permission.WRITE_CALL_LOG))
            if (Build.VERSION.SDK_INT >= 33) add(perm(Icons.Rounded.Notifications, t("Bildirishnoma"), t("Uzoq skanerlash davomida jarayonni ko‘rsatish uchun."), Manifest.permission.POST_NOTIFICATIONS))
        }
    }
    Page(t("Ruxsatlar"), null, bottom = { NeonButton(t("Davom etish"), tag = "continue") { vm.set(Prefs.ONBOARDED, true); nav.home() } }) {
        P(t("Hech biri majburiy emas. Bermagan ruxsatingizga tegishli bo‘lim ishlamaydi, qolganlari ishlayveradi."))
        items.forEach { i ->
            RowItem(i.icon, i.title, i.why, if (i.ok) C.Good else C.Lilac, onClick = if (i.ok) null else i.request) {
                if (i.ok) Icon(Icons.Rounded.CheckCircle, t("Berilgan"), tint = C.Good) else TextButton(i.request) { Text(t("Berish"), color = C.Cyan) }
            }
        }
        if (Build.VERSION.SDK_INT >= 33 && Access.declared(ctx, Manifest.permission.READ_SMS)) {
            Note(t("SMS yoki qo‘ng‘iroq ruxsati kulrang bo‘lsa: Sozlamalar → Ilovalar → ESIMDA → yuqoridagi ⋮ → «Cheklangan sozlamalarga ruxsat berish»."))
            GhostButton(t("Ilova sozlamalarini ochish"), icon = Icons.Rounded.Settings) { ctx.appSettings() }
        }
        Muted("ESIMDA ${BuildConfig.VERSION_NAME}", Modifier.testTag("version"))
    }
}
