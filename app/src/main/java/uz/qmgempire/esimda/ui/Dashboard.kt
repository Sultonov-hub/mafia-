package uz.qmgempire.esimda.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.core.humanCount
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.scan.Access

private data class Tile(val key: String, val icon: ImageVector, val title: String, val text: String, val color: Color, val open: () -> Unit)

@OptIn(kotlinx.coroutines.ExperimentalCoroutinesApi::class)
@Composable
fun DashboardScreen(vm: MainVm, nav: Nav) {
    val ctx = LocalContext.current
    val last by vm.last.collectAsStateWithLifecycle()
    val scan by vm.scan.collectAsStateWithLifecycle()
    val counts by remember { vm.last.flatMapLatest { s -> if (s == null) flowOf(emptyList()) else vm.g.dao.kindCounts(s.id) } }.collectAsStateWithLifecycle(emptyList())
    var access by remember { mutableStateOf(true) }
    LifecycleEventEffect(Lifecycle.Event.ON_RESUME) { access = Access.anyMedia(ctx) }
    val calls = remember { Access.declared(ctx, android.Manifest.permission.READ_SMS) }
    val running = scan?.running == true

    fun files(kind: Kind) { vm.show(Filter(last?.id ?: 0, kind)); nav.go("found") }
    fun n(kind: Kind) = counts.firstOrNull { it.name == kind.name }?.n
    fun found(kind: Kind, none: String) = when { last == null -> none; n(kind) == null -> t("Tiklanadigani topilmadi"); else -> t("%s ta topildi", humanCount(n(kind)!!)) }
    val tiles = listOf(
        Tile("images", Icons.Rounded.Image, t("Rasmlar"), found(Kind.IMAGE, t("O‘chirilgan rasmlar")), C.Violet) { files(Kind.IMAGE) },
        Tile("videos", Icons.Rounded.Movie, t("Videolar"), found(Kind.VIDEO, t("O‘chirilgan videolar")), C.Blue) { files(Kind.VIDEO) },
        Tile("audio", Icons.Rounded.GraphicEq, t("Audio"), found(Kind.AUDIO, t("Musiqa va ovozlar")), C.Cyan) { files(Kind.AUDIO) },
        Tile("sms", Icons.Rounded.Sms, t("SMS"), t("Arxiv va solishtirish"), C.Violet) { nav.go("records/SMS") },
        Tile("contacts", Icons.Rounded.Contacts, t("Kontaktlar"), t("Topish va qaytarish"), C.Blue) { nav.go("records/CONTACT") },
        Tile("calls", Icons.Rounded.Call, t("Qo‘ng‘iroqlar"), t("Tarixni saqlash"), C.Cyan) { nav.go("records/CALL") },
        Tile("telegram", Icons.AutoMirrored.Rounded.Send, "Telegram", t("Eksportni ochish"), C.Blue) { nav.go("social/TELEGRAM") },
        Tile("instagram", Icons.Rounded.PhotoCamera, "Instagram", t("Arxivni ochish"), C.Violet) { nav.go("social/INSTAGRAM") },
        Tile("whatsapp", Icons.AutoMirrored.Rounded.Chat, "WhatsApp", t("Chat va media"), C.Good) { nav.go("social/WHATSAPP") },
        Tile("deep", Icons.Rounded.Radar, t("Chuqur skanerlash"), t("Kesh, obraz, root"), C.Cyan) { nav.go("deep") },
        Tile("ai", Icons.Rounded.AutoAwesome, t("AI tahlil"), t("Guruhlash, dublikat"), C.Violet) { nav.go("ai") },
        Tile("history", Icons.Rounded.History, t("Tiklash tarixi"), t("Oldingi natijalar"), C.Blue) { nav.go("history") },
        Tile("security", Icons.Rounded.Shield, t("Xavfsizlik"), t("Qulf va ma’lumotlar"), C.Good) { nav.go("security") },
        Tile("settings", Icons.Rounded.Settings, t("Sozlamalar"), t("Papka, ko‘rinish"), C.Lilac) { nav.go("settings") },
    ).filter { calls || it.key !in setOf("sms", "calls") }
    val motion = LocalMotion.current
    val enter = remember { Animatable(if (motion) 0f else 1f) }
    LaunchedEffect(Unit) { enter.animateTo(1f, tween(650)) }

    LazyVerticalGrid(GridCells.Adaptive(150.dp), Modifier.fillMaxSize().backdrop().safeDrawingPadding().testTag("home"), contentPadding = PaddingValues(20.dp, 12.dp, 20.dp, 24.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.Bottom) {
                    Text("ESIMDA", style = MaterialTheme.typography.headlineMedium)
                    Text("QMG EMPIRE", color = C.Muted, style = MaterialTheme.typography.labelMedium)
                }
                MemoryCore(Modifier.widthIn(max = 270.dp).press { nav.go(if (running) "progress" else "mode") }, if (running) scan?.fraction else null, running)
                Text(t("Raqamli xotirangiz yana siz bilan!"), color = C.Cyan, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center)
                if (running) NeonButton(t("Skanerlash davom etmoqda"), icon = Icons.Rounded.Radar, tag = "scan") { nav.go("progress") }
                else NeonButton(t("Skanerlashni boshlash"), icon = Icons.Rounded.Radar, tag = "scan") { nav.go("mode") }
                if (!running) GhostButton(t("Kamera va Telegram: %d-yildan beri", sinceYear), icon = Icons.Rounded.PhotoLibrary, color = C.Cyan, tag = "goal") {
                    if (!Access.allFiles(ctx)) nav.go("permissions") else { vm.goal = true; vm.g.jobs.startScan(uz.qmgempire.esimda.scan.ScanRequest(uz.qmgempire.esimda.data.Mode.DEEP, setOf(Kind.IMAGE, Kind.VIDEO), duplicates = false)); nav.go("progress") }
                }
                last?.let { s ->
                    GhostButton(if (s.recoverable > 0) t("Oxirgi natija: %s ta fayl", humanCount(s.recoverable)) else t("Oxirgi natijani ko‘rish"), icon = Icons.Rounded.FolderOpen, tag = "last") { vm.show(Filter(s.id)); nav.go("found") }
                }
                if (!access) Glass(glow = C.Warn, onClick = { nav.go("permissions") }) {
                    Text(t("Fayllarga ruxsat berilmagan"), style = MaterialTheme.typography.titleSmall, color = C.Warn)
                    P(t("Ruxsatsiz skanerlash deyarli hech narsa topa olmaydi. Berish uchun bosing."))
                }
            }
        }
        itemsIndexed(tiles, key = { _, x -> x.key }) { i, x ->
            Column(Modifier.graphicsLayer { val p = ((enter.value * 1.6f) - i * .04f).coerceIn(0f, 1f); alpha = p; translationY = (1 - p) * 40 }
                .press(onClick = x.open).fillMaxWidth().heightIn(min = 124.dp).glass(glow = x.color).padding(14.dp).testTag("tile_${x.key}"), Arrangement.SpaceBetween) {
                DepthIcon(x.icon, x.color)
                Column(Modifier.padding(top = 10.dp)) {
                    Text(x.title, style = MaterialTheme.typography.titleMedium)
                    Text(x.text, style = MaterialTheme.typography.bodySmall, color = C.Muted)
                }
            }
        }
        item(span = { GridItemSpan(maxLineSpan) }) { Text("QMG EMPIRE · Powered by AI", Modifier.fillMaxWidth().padding(top = 8.dp), C.Muted, textAlign = TextAlign.Center, style = MaterialTheme.typography.labelSmall) }
    }
}
