package uz.qmgempire.esimda.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.Nav
import uz.qmgempire.esimda.core.*
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.RunState

@Composable
fun HistoryScreen(vm: MainVm, nav: Nav) {
    var tab by remember { mutableIntStateOf(0) }
    val sessions by remember { vm.g.dao.sessions() }.collectAsStateWithLifecycle(emptyList())
    val done by remember { vm.g.dao.recovered() }.collectAsStateWithLifecycle(emptyList())
    val scope = rememberCoroutineScope()
    Page(t("Xotira tarixi"), nav::back) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Pill(t("Skanerlashlar · %d", sessions.size), tab == 0) { tab = 0 }; Pill(t("Tiklangan fayllar · %d", done.count { it.uri != null }), tab == 1, tag = "tab_recovered") { tab = 1 } }
        if (tab == 0) {
            if (sessions.isEmpty()) Empty(Icons.Rounded.History, t("Tarix bo‘sh"), t("Birinchi skanerlashdan keyin natija shu yerda saqlanadi."), t("Skanerlashni boshlash")) { nav.go("mode") }
            sessions.forEach { s ->
                val state = when (s.state) { RunState.DONE -> t("tugagan"); RunState.STOPPED -> t("to‘xtatilgan"); RunState.FAILED -> t("xato: %s", s.note); RunState.RUNNING -> t("davom etmoqda") }
                RowItem(Icons.Rounded.Radar, if (s.note.isNotBlank() && s.state != RunState.FAILED) s.note else s.mode.title, t("%s · %s ta tiklanadigan · %s", date(s.startedAt, true), humanCount(s.recoverable), state), if (s.state == RunState.FAILED) C.DangerText else C.Lilac, { if (s.state == RunState.RUNNING) nav.go("progress") else { vm.show(Filter(s.id, existing = s.recoverable == 0)); nav.go("found") } }) {
                    if (s.state != RunState.RUNNING) IconButton({ scope.launch { vm.g.dao.dropFound(s.id); vm.g.dao.dropSession(s.id) } }) { Icon(Icons.Rounded.DeleteOutline, t("Tarixdan o‘chirish"), tint = C.Muted) }
                }
            }
        } else {
            if (done.isEmpty()) Empty(Icons.Rounded.Restore, t("Hali fayl tiklanmagan"), t("Topilgan faylni tanlab «Tiklash»ni bosing."))
            else GhostButton(t("Ro‘yxatni tozalash (fayllar qoladi)"), icon = Icons.Rounded.CleaningServices) { scope.launch { vm.g.dao.clearRecovered() } }
            done.take(300).forEach { RecoveredRow(it) }
        }
    }
}

@Composable
fun AiScreen(vm: MainVm, nav: Nav) {
    val last by vm.last.collectAsStateWithLifecycle()
    val st by vm.g.ai.state.collectAsStateWithLifecycle()
    val s = last
    if (s == null) { Page(t("AI tahlil"), nav::back) { Empty(Icons.Rounded.AutoAwesome, t("Tahlil uchun fayl yo‘q"), t("Avval skanerlang, keyin rasmlar mazmuni bo‘yicha guruhlanadi."), t("Skanerlashni boshlash")) { nav.go("mode") } }; return }
    val labels by remember(s.id) { vm.g.dao.labelCounts(s.id) }.collectAsStateWithLifecycle(emptyList())
    val statuses by remember(s.id) { vm.g.dao.statusCounts(s.id) }.collectAsStateWithLifecycle(emptyList())
    val years by remember(s.id) { vm.g.dao.yearCounts(s.id) }.collectAsStateWithLifecycle(emptyList())
    val busy = st?.running == true
    var similar by remember { mutableStateOf<List<List<Found>>>(emptyList()) }
    var dups by remember { mutableStateOf<List<Found>>(emptyList()) }
    LaunchedEffect(s.id, busy) { if (!busy) withContext(Dispatchers.Default) { similar = Similarity.groups(vm.g.dao.hashed(s.id).take(4000).map { it to it.dhash!! }).sortedByDescending { it.size }; dups = vm.g.dao.duplicates(s.id) } }
    fun open(f: Filter) { vm.show(f); nav.go("found") }
    Page(t("AI tahlil"), nav::back, bottom = {
        if (busy) GhostButton(t("To‘xtatish"), icon = Icons.Rounded.Stop, color = C.DangerText) { vm.g.ai.stop() } else NeonButton(if (labels.isEmpty()) t("Tahlilni boshlash") else t("Qolganini tahlil qilish"), icon = Icons.Rounded.AutoAwesome, tag = "ai_start") { vm.g.ai.start(s.id) }
    }) {
        st?.takeIf { it.session == s.id }?.let { a ->
            Glass(glow = C.Violet, tag = if (a.running) "ai_running" else "ai_done") {
                Text(if (a.running) t("%d / %d rasm", a.done, a.total) else t("%d ta rasm tahlil qilindi", a.done), style = MaterialTheme.typography.titleLarge)
                if (a.running) Bar(if (a.total > 0) a.done.toFloat() / a.total else null)
                if (a.damaged > 0) P(t("%d tasi ochilmadi va buzilgan deb belgilandi", a.damaged))
                a.error?.let { P(it, C.DangerText) }
            }
        }
        H(t("Mazmuni bo‘yicha"))
        if (labels.isEmpty()) P(t("Rasmlarni telefonning o‘zidagi neyron model ko‘rib chiqadi: odamlar, tabiat, hujjat, taom va hokazo. Internet kerak emas."))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) { labels.forEach { l -> Pill("${l.name} · ${l.n}", false) { open(Filter(s.id, label = l.name, existing = true)) } } }
        H(t("Holati bo‘yicha"))
        statuses.forEach { r -> val x = Status.valueOf(r.name); RowItem(Icons.Rounded.Lens, "${x.title}: ${humanCount(r.n)}", humanSize(r.bytes), x.color(), { open(Filter(s.id, status = x, existing = true)) }) }
        H(t("Takrorlanganlar"))
        val extra = dups.groupBy { it.sha }.values.sumOf { g -> g.drop(1).sumOf { it.size } }
        if (dups.isEmpty()) P(t("Aynan bir xil fayl topilmadi. Dublikatlar chuqur skanerlashda solishtiriladi."))
        else RowItem(Icons.Rounded.ContentCopy, t("%d guruh bir xil fayl", dups.distinctBy { it.sha }.size), t("Ortiqcha nusxalar: %s. ESIMDA ularni o‘chirmaydi.", humanSize(extra)), C.Cyan, { open(Filter(s.id, duplicates = true, existing = true)) })
        similar.take(12).forEach { g ->
            Glass { Text(t("O‘xshash rasmlar: %d ta", g.size), style = MaterialTheme.typography.titleSmall)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { g.take(4).forEach { f -> Thumb(f, f.kind, Modifier.weight(1f).aspectRatio(1f).clip(RoundedCornerShape(10.dp)).press { nav.go("preview/${f.id}") }) }; repeat(4 - g.size.coerceAtMost(4)) { Spacer(Modifier.weight(1f)) } } }
        }
        if (years.isNotEmpty()) { H(t("Yillar bo‘yicha")); val max = years.maxOf { it.n }
            years.take(15).forEach { y -> Row(Modifier.fillMaxWidth().press { open(Filter(s.id, existing = true, text = y.name)) }.heightIn(min = 40.dp), Arrangement.spacedBy(12.dp), Alignment.CenterVertically) { Text(y.name, Modifier.width(48.dp), style = MaterialTheme.typography.titleMedium); Bar(y.n.toFloat() / max, Modifier.weight(1f)); Text(humanCount(y.n), Modifier.width(60.dp), C.Muted) } } }
        Muted(t("Mazmunni ML Kit modeli aniqlaydi va ba’zan adashadi. Holat va ishonchlilik foizi esa model emas, aniq tekshiruv qoidalari bilan hisoblanadi."))
    }
}
