package uz.qmg.mediadownloader.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlin.math.roundToInt
import uz.qmg.mediadownloader.BuildConfig
import uz.qmg.mediadownloader.security.SecretId

@Composable
fun SettingsScreen(model: MainViewModel) {
    val prefs by model.graph.settings.prefs.collectAsStateWithLifecycle()
    val saved by model.graph.secrets.configured.collectAsStateWithLifecycle()
    val context = LocalContext.current
    var editing by remember { mutableStateOf<SecretId?>(null) }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 28.dp)) {
        ScreenTitle("Sozlamalar")
        Section("Yuklash") {
            Stepper("Bir vaqtda yuklash", "${prefs.parallel} ta fayl", prefs.parallel, 1..5) { v -> model.graph.settings.update { it.copy(parallel = v) } }
            Stepper("Xatodan keyin qayta urinish", "${prefs.retries} marta", prefs.retries, 0..10) { v -> model.graph.settings.update { it.copy(retries = v) } }
            Row(
                Modifier.fillMaxWidth().toggleable(prefs.wifiOnly, role = Role.Switch) { v -> model.graph.settings.update { it.copy(wifiOnly = v) } }.padding(vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text("Faqat Wi-Fi orqali", style = MaterialTheme.typography.titleSmall)
                    Text("Mobil internetda yuklash kutib turadi", color = Palette.Muted, style = MaterialTheme.typography.bodySmall)
                }
                Switch(prefs.wifiOnly, null)
            }
        }
        Section("API kalitlar") {
            Text("Wikimedia Commons va Openverse kalitsiz ishlaydi. Kalitlar telefoningizdagi Android Keystore bilan shifrlanadi va faqat o‘z xizmatiga yuboriladi.", color = Palette.Muted, style = MaterialTheme.typography.bodySmall)
            SecretId.entries.forEach { id ->
                Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(id.label, style = MaterialTheme.typography.titleSmall)
                        Text(if (id in saved) "Kalit saqlangan" else id.help, color = if (id in saved) Palette.Good else Palette.Muted, style = MaterialTheme.typography.bodySmall)
                    }
                    TextButton({ editing = id }) { Text(if (id in saved) "O‘zgartirish" else "Qo‘shish", color = Palette.Lilac) }
                }
            }
        }
        Section("Maxfiylik") {
            Text(
                "Ilovada kuzatuv, reklama va o‘z serverimiz yo‘q. Qidiruv so‘zi faqat media manbalariga, noma’lum o‘zbekcha so‘zlar Vikipediyaga (Gemini kaliti bo‘lsa, Google’ga) yuboriladi. Yuklashlar ro‘yxati telefoningizdan chiqmaydi.",
                color = Palette.Muted, style = MaterialTheme.typography.bodyMedium,
            )
        }
        Section("Ilova haqida") {
            Text("QMG MEDIA DOWNLOADER ${BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.titleSmall)
            Text("Fayllar Galereyada Pictures/QMG va Movies/QMG papkalarida saqlanadi. DRM, login va yopiq kontent himoyasi chetlab o‘tilmaydi.", color = Palette.Muted, style = MaterialTheme.typography.bodyMedium)
        }
    }

    editing?.let { id ->
        var value by remember(id) { mutableStateOf("") }
        AlertDialog(
            { editing = null }, containerColor = Palette.Graphite, title = { Text("${id.label} kaliti") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(id.help, color = Palette.Muted, style = MaterialTheme.typography.bodyMedium)
                    OutlinedTextField(
                        value, { value = it }, Modifier.fillMaxWidth(), label = { Text("Kalit") }, singleLine = true, shape = controlShape, colors = fieldColors(),
                        visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, autoCorrectEnabled = false),
                    )
                    TextButton({ openWeb(context, id.site, model) }) { Text("Kalitni olish sahifasi", color = Palette.Lilac) }
                }
            },
            confirmButton = { TextButton({ model.saveKey(id, value); editing = null }, enabled = value.isNotBlank()) { Text("Saqlash") } },
            dismissButton = {
                if (id in saved) TextButton({ model.saveKey(id, null); editing = null }) { Text("Kalitni o‘chirish", color = Palette.Bad) }
                else TextButton({ editing = null }) { Text("Bekor", color = Palette.Muted) }
            },
        )
    }
}

@Composable
private fun Section(title: String, content: @Composable () -> Unit) {
    Text(title, Modifier.padding(top = 14.dp, bottom = 8.dp), style = MaterialTheme.typography.titleLarge)
    Column(Modifier.fillMaxWidth().clip(cardShape).background(Palette.Graphite).padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) { content() }
}

@Composable
private fun Stepper(title: String, valueText: String, value: Int, range: IntRange, onChange: (Int) -> Unit) = Column {
    Row {
        Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleSmall)
        Text(valueText, color = Palette.Lilac, style = MaterialTheme.typography.titleSmall)
    }
    Slider(
        value.toFloat(), { v -> v.roundToInt().let { if (it != value) onChange(it) } }, Modifier.semantics { contentDescription = title },
        valueRange = range.first.toFloat()..range.last.toFloat(), steps = range.last - range.first - 1,
        colors = SliderDefaults.colors(inactiveTrackColor = Palette.GraphiteHigh),
    )
}
