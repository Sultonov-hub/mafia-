package uz.qmg.mediadownloader.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.data.Variant

fun Variant.describe(durationSec: Int = 0): String {
    val quality = if (longEdge > 0) Quality.of(longEdge) else Quality.ANY
    return listOfNotNull(
        if (width > 0 && height > 0) "$width×$height" else null,
        quality.takeIf { it != Quality.ANY }?.label,
        if (sizeBytes > 0) bytes(sizeBytes) else null,
        mime?.substringAfter('/')?.uppercase()?.takeIf { it.length <= 5 && it !in label },
    ).joinToString(" · ").ifEmpty { "Hajmi yuklashda aniqlanadi" }
}

/** Topilgan media: ko'rinish, sifat tanlash, papka, litsenziya va yuklash tugmasi. */
@Composable
fun MediaDetail(item: MediaItem, folders: List<String>, model: MainViewModel, modifier: Modifier = Modifier, onQueued: () -> Unit = {}) {
    val context = LocalContext.current
    var selected by rememberSaveable(item.id) { mutableIntStateOf(item.variants.indexOfFirst { it.longEdge in 1..1920 }.coerceAtLeast(0)) }
    var folder by rememberSaveable(item.id) { mutableStateOf("") }
    var duplicate by remember(item.id) { mutableStateOf(false) }
    val variant = item.variants[selected.coerceIn(item.variants.indices)]
    val gate = rememberDownloadGate { model.say("Xotira ruxsatisiz faylni saqlab bo‘lmaydi") }

    Column(modifier) {
        Thumb(item.thumbUrl, item.kind, Modifier.fillMaxWidth().aspectRatio(16f / 10f).clip(cardShape), ContentScale.Fit)
        Text(item.title, Modifier.padding(top = 14.dp), style = MaterialTheme.typography.titleLarge, maxLines = 3, overflow = TextOverflow.Ellipsis)
        Text(
            listOfNotNull(item.source, item.author, if (item.durationSec > 0) duration(item.durationSec) else null).joinToString(" · "),
            Modifier.padding(top = 4.dp), color = Palette.Muted, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis,
        )
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text("Litsenziya: ${item.license ?: "noma’lum"}", Modifier.weight(1f), color = if (item.license == null) Palette.Warn else Palette.Good, style = MaterialTheme.typography.bodySmall)
            TextButton({ openWeb(context, item.pageUrl, model) }) { Text("Sahifasi", color = Palette.Lilac) }
        }
        if (item.license == null) {
            Text("Bu faylni faqat o‘zingizniki bo‘lsa yoki muallif ruxsat bergan bo‘lsa ishlating.", Modifier.padding(bottom = 6.dp), color = Palette.Muted, style = MaterialTheme.typography.bodySmall)
        }

        Text("Sifat va format", Modifier.padding(top = 10.dp, bottom = 8.dp), style = MaterialTheme.typography.titleMedium)
        Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            item.variants.forEachIndexed { index, option ->
                Row(
                    Modifier.fillMaxWidth().clip(controlShape).background(Palette.GraphiteHigh)
                        .border(1.dp, if (index == selected) Palette.Violet else Palette.GraphiteHigh, controlShape)
                        .selectable(index == selected, role = Role.RadioButton) { selected = index }.heightIn(min = 56.dp).padding(horizontal = 14.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    RadioButton(index == selected, onClick = null)
                    Column(Modifier.padding(start = 12.dp)) {
                        Text(option.label, style = MaterialTheme.typography.titleSmall)
                        if (option.mime == "video/ogg") Text("Telefon pleyeri ochmasligi mumkin (VLC kerak)", color = Palette.Warn, style = MaterialTheme.typography.bodySmall)
                        Text(option.describe(), color = Palette.Muted, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
        FolderPicker(folder, folders, Modifier.padding(top = 14.dp)) { folder = it }
        Button(
            onClick = { gate { model.download(item, variant, folder, onAdded = onQueued) { duplicate = true } } },
            Modifier.padding(top = 16.dp).fillMaxWidth().height(54.dp).testTag("download"), shape = controlShape,
        ) {
            Icon(Icons.Filled.Download, null)
            Gap(10.dp)
            Text("Yuklab olish")
        }
    }
    if (duplicate) {
        AlertDialog(
            onDismissRequest = { duplicate = false }, containerColor = Palette.Graphite,
            title = { Text("Bu fayl allaqachon bor") }, text = { Text("Shu fayl ro‘yxatingizda turibdi. Yana bir nusxasini yuklaysizmi?") },
            confirmButton = { TextButton({ duplicate = false; gate { model.download(item, variant, folder, force = true, onAdded = onQueued) } }) { Text("Yana yuklash", color = Palette.Lilac) } },
            dismissButton = { TextButton({ duplicate = false }) { Text("Yo‘q", color = Palette.Muted) } },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FolderPicker(value: String, folders: List<String>, modifier: Modifier = Modifier, onChange: (String) -> Unit) = Column(modifier) {
    OutlinedTextField(
        value, { onChange(it.take(40)) }, Modifier.fillMaxWidth(), label = { Text("Papka (ixtiyoriy)") }, placeholder = { Text("Masalan: Darslar") },
        singleLine = true, shape = controlShape, colors = fieldColors(), keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
    )
    if (folders.isNotEmpty()) FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 4.dp)) {
        folders.take(8).forEach { name -> FilterChip(value == name, { onChange(if (value == name) "" else name) }, { Text(name) }) }
    }
}
