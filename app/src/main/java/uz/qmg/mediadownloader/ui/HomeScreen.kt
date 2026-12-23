package uz.qmg.mediadownloader.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.ContentPaste
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uz.qmg.mediadownloader.data.Status

val topics = listOf("Tarixiy shaxslar", "Avtomobillar", "Tabiat", "Texnologiyalar", "Sun’iy intellekt", "Sport", "Samarqand", "Kosmos")

@Composable
fun HomeScreen(model: MainViewModel, library: Library, go: (Tab) -> Unit) {
    val progress by model.progress.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val running = library.active.filter { it.status == Status.RUNNING || it.status == Status.QUEUED || it.status == Status.WAITING }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 24.dp)) {
        item {
            Column(
                Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(androidx.compose.ui.graphics.Color(0xFF2B1D5C), Palette.Ink)))
                    .padding(start = 20.dp, end = 20.dp, top = 28.dp, bottom = 20.dp),
            ) {
                Text("QMG MEDIA DOWNLOADER", color = Palette.Lilac, style = MaterialTheme.typography.labelMedium)
                Text("Barcha media —\nbir joyda.", Modifier.padding(top = 10.dp, bottom = 22.dp), style = MaterialTheme.typography.displaySmall)
                Button(
                    onClick = {
                        val text = clipboard(context)
                        if (text != null) model.setLink(text)
                        go(Tab.LINK)
                        if (text != null) model.resolveLink()
                    },
                    Modifier.fillMaxWidth().height(54.dp), shape = controlShape,
                ) {
                    Icon(Icons.Filled.ContentPaste, null)
                    Gap(10.dp)
                    Text("Nusxalangan havolani ochish")
                }
                Button({ go(Tab.SEARCH) }, Modifier.padding(top = 10.dp).fillMaxWidth().height(54.dp), shape = controlShape, colors = quietButton()) {
                    Icon(Icons.Filled.AutoAwesome, null, tint = Palette.Lilac)
                    Gap(10.dp)
                    Text("Mavzu bo‘yicha qidirish")
                }
            }
        }
        if (running.isNotEmpty()) {
            item { Heading("Hozir yuklanmoqda", "Hammasi") { go(Tab.DOWNLOADS) } }
            items(running.take(3), key = { it.id }) { ActiveRow(it, progress[it.id], model, Modifier.padding(horizontal = 20.dp, vertical = 5.dp)) }
        }
        item { Heading("Mavzular") }
        item {
            LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(topics) { topic ->
                    Text(
                        topic,
                        Modifier.clip(controlShape).background(Palette.Graphite).clickable { go(Tab.SEARCH); model.search(topic) }.padding(horizontal = 16.dp, vertical = 14.dp),
                        style = MaterialTheme.typography.titleSmall,
                    )
                }
            }
        }
        if (library.recent.isNotEmpty()) {
            item { Heading("Oxirgi yuklanganlar", "Hammasi") { go(Tab.DOWNLOADS) } }
            item {
                LazyRow(contentPadding = PaddingValues(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(library.recent, key = { it.id }) { row ->
                        Column(Modifier.width(132.dp).clickable { openFile(context, row, model) }) {
                            Thumb(row.contentUri, row.kind, Modifier.fillMaxWidth().aspectRatio(1f).clip(cardShape), fallback = row.thumbUrl)
                            Text(row.title, Modifier.padding(top = 6.dp), maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
            item {
                Text(
                    "Jami ${library.totalImages} ta rasm va ${library.totalVideos} ta video, ${bytes(library.totalBytes)}",
                    Modifier.padding(horizontal = 20.dp, vertical = 20.dp), color = Palette.Muted, style = MaterialTheme.typography.bodyMedium,
                )
            }
        } else if (library.ready && running.isEmpty()) {
            item {
                Box(Modifier.padding(horizontal = 20.dp, vertical = 24.dp).fillMaxWidth().clip(cardShape).background(Palette.Graphite).padding(18.dp)) {
                    Text(
                        "Havolani istalgan ilovadan «Ulashish» tugmasi orqali ham shu yerga yuborsangiz bo‘ladi.",
                        color = Palette.Muted, style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }
    }
}

@Composable
private fun Heading(text: String, action: String? = null, onAction: () -> Unit = {}) = Row(
    Modifier.fillMaxWidth().padding(start = 20.dp, end = 8.dp, top = 14.dp).height(48.dp), verticalAlignment = Alignment.CenterVertically,
) {
    Text(text, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
    if (action != null) TextButton(onAction) { Text(action, color = Palette.Lilac) }
}
