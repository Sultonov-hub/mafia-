package uz.qmg.mediadownloader.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Sort
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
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
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.engine.Progress

@Composable
fun DownloadsScreen(model: MainViewModel, library: Library, go: (Tab) -> Unit) {
    val filter by model.filter.collectAsStateWithLifecycle()
    val progress by model.progress.collectAsStateWithLifecycle()
    var sorting by remember { mutableStateOf(false) }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 28.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item { ScreenTitle("Yuklanganlar", "${library.totalImages} ta rasm, ${library.totalVideos} ta video, ${bytes(library.totalBytes)}") }
        if (library.active.isNotEmpty()) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Navbat", Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
                    if (library.active.any { it.status == Status.RUNNING || it.status == Status.QUEUED }) TextButton(model::pauseAll) { Text("Hammasini to‘xtatib turish", color = Palette.Lilac) }
                }
            }
            items(library.active, key = { "a${it.id}" }) { ActiveRow(it, progress[it.id], model, Modifier.animateItem()) }
            item { Text("Fayllar", Modifier.padding(top = 10.dp), style = MaterialTheme.typography.titleLarge) }
        }
        item {
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        filter.query, { q -> model.filter.value = filter.copy(query = q) }, Modifier.weight(1f), placeholder = { Text("Fayllardan qidirish") },
                        singleLine = true, shape = controlShape, colors = fieldColors(),
                    )
                    Box {
                        IconButton({ sorting = true }) { Icon(Icons.AutoMirrored.Filled.Sort, "Saralash: ${filter.sort.label}") }
                        DropdownMenu(sorting, { sorting = false }, containerColor = Palette.GraphiteHigh) {
                            SortBy.entries.forEach { sort ->
                                DropdownMenuItem({ Text(sort.label, color = if (sort == filter.sort) Palette.Lilac else Palette.Text) }, { sorting = false; model.filter.value = filter.copy(sort = sort) })
                            }
                        }
                    }
                }
                Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    MediaKind.entries.forEach { kind ->
                        FilterChip(filter.kind == kind, { model.filter.value = filter.copy(kind = if (filter.kind == kind) null else kind) }, { Text(if (kind == MediaKind.IMAGE) "Rasmlar" else "Videolar") })
                    }
                    if (library.duplicateCount > 0 || filter.duplicates) FilterChip(filter.duplicates, { model.filter.value = filter.copy(duplicates = !filter.duplicates) }, { Text("Takroriy (${library.duplicateCount})") })
                    library.folders.forEach { name ->
                        FilterChip(filter.folder == name, { model.filter.value = filter.copy(folder = if (filter.folder == name) null else name) }, { Text(name) }, leadingIcon = { Icon(Icons.Outlined.FolderOpen, null, Modifier.size(18.dp)) })
                    }
                }
            }
        }
        items(library.files, key = { "f${it.id}" }) { FileRow(it, library.folders, model, Modifier.animateItem()) }
        if (library.files.isEmpty() && library.ready) item {
            if (library.totalImages + library.totalVideos == 0) {
                EmptyState(Icons.Outlined.FolderOpen, "Hali fayl yo‘q", "Yuklangan rasm va videolar shu yerda turadi.") { TextButton({ go(Tab.SEARCH) }) { Text("Qidirishni boshlash", color = Palette.Lilac) } }
            } else EmptyState(Icons.Outlined.FolderOpen, "Mos fayl topilmadi", "Filtr yoki qidiruv so‘zini o‘zgartirib ko‘ring.")
        }
    }
}

@Composable
fun ActiveRow(row: DownloadRow, live: Progress?, model: MainViewModel, modifier: Modifier = Modifier) {
    val done = live?.done ?: row.downloadedBytes
    val total = live?.total?.takeIf { it > 0 } ?: row.totalBytes
    val fraction = if (total > 0) (done.toDouble() / total).toFloat().coerceIn(0f, 1f) else null
    val running = row.status == Status.RUNNING
    Row(modifier.fillMaxWidth().clip(cardShape).background(Palette.Graphite).padding(12.dp).testTag("active"), verticalAlignment = Alignment.CenterVertically) {
        Thumb(row.thumbUrl, row.kind, Modifier.size(58.dp).clip(controlShape))
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(row.title, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.titleSmall)
                if (fraction != null) Text("${(fraction * 100).toInt()}%", Modifier.padding(start = 8.dp), color = Palette.Lilac, style = MaterialTheme.typography.titleMedium)
            }
            StreamBar(if (running) fraction else fraction ?: 0f, running, Modifier.padding(vertical = 7.dp))
            Text(
                when (row.status) {
                    Status.RUNNING -> listOfNotNull(if (total > 0) "${bytes(done)} / ${bytes(total)}" else bytes(done), live?.bytesPerSecond?.takeIf { it > 0 }?.let { "${bytes(it)}/s" }).joinToString(" · ")
                    Status.QUEUED -> "Navbatda"
                    Status.PAUSED -> "To‘xtatib turilgan" + if (done > 0) " · ${bytes(done)}" else ""
                    Status.WAITING -> "Internet kutilmoqda, o‘zi davom etadi"
                    else -> row.error ?: "Xato"
                },
                color = if (row.status == Status.FAILED) Palette.Bad else Palette.Muted, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis,
            )
        }
        when (row.status) {
            Status.RUNNING, Status.QUEUED, Status.WAITING -> IconButton({ model.pause(row.id) }) { Icon(Icons.Filled.Pause, "To‘xtatib turish") }
            Status.FAILED -> IconButton({ model.resume(row.id) }) { Icon(Icons.Filled.Refresh, "Qayta urinish") }
            else -> IconButton({ model.resume(row.id) }) { Icon(Icons.Filled.PlayArrow, "Davom ettirish") }
        }
        IconButton({ model.cancel(row.id) }) { Icon(Icons.Filled.Close, "Bekor qilish", tint = Palette.Muted) }
    }
}

@Composable
private fun FileRow(row: DownloadRow, folders: List<String>, model: MainViewModel, modifier: Modifier) {
    val context = LocalContext.current
    var menu by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var moving by remember { mutableStateOf(false) }
    Row(modifier.fillMaxWidth().clip(cardShape).background(Palette.Graphite).clickable { openFile(context, row, model) }.padding(10.dp).testTag("file"), verticalAlignment = Alignment.CenterVertically) {
        Thumb(row.contentUri, row.kind, Modifier.size(64.dp).clip(controlShape), fallback = row.thumbUrl)
        Column(Modifier.weight(1f).padding(start = 12.dp)) {
            Text(row.title, maxLines = 2, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.titleSmall)
            Text(
                listOfNotNull(row.kind.label, bytes(row.totalBytes), row.source, row.folder.ifEmpty { null }).joinToString(" · "),
                Modifier.padding(top = 2.dp), color = Palette.Muted, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodySmall,
            )
            if (row.license != null) Text(listOfNotNull(row.license, row.author).joinToString(", "), color = Palette.Muted, maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodySmall)
        }
        Box {
            IconButton({ menu = true }) { Icon(Icons.Filled.MoreVert, "Amallar") }
            DropdownMenu(menu, { menu = false }, containerColor = Palette.GraphiteHigh) {
                DropdownMenuItem({ Text("Ochish") }, { menu = false; openFile(context, row, model) })
                DropdownMenuItem({ Text("Ulashish") }, { menu = false; shareFile(context, row, model) })
                DropdownMenuItem({ Text("Papkaga ko‘chirish") }, { menu = false; moving = true })
                DropdownMenuItem({ Text("O‘chirish", color = Palette.Bad) }, { menu = false; deleting = true })
            }
        }
    }
    if (deleting) AlertDialog(
        { deleting = false }, containerColor = Palette.Graphite, title = { Text("Fayl o‘chirilsinmi?") }, text = { Text("«${row.title}» telefon galereyasidan ham o‘chadi. Qaytarib bo‘lmaydi.") },
        confirmButton = { TextButton({ deleting = false; model.delete(row) }) { Text("O‘chirish", color = Palette.Bad) } },
        dismissButton = { TextButton({ deleting = false }) { Text("Qolsin", color = Palette.Text) } },
    )
    if (moving) {
        var name by remember { mutableStateOf(row.folder) }
        AlertDialog(
            { moving = false }, containerColor = Palette.Graphite, title = { Text("Papkaga ko‘chirish") }, text = { FolderPicker(name, folders) { name = it } },
            confirmButton = { TextButton({ moving = false; model.move(row, name) }) { Text("Ko‘chirish", color = Palette.Lilac) } },
            dismissButton = { TextButton({ moving = false }) { Text("Bekor", color = Palette.Muted) } },
        )
    }
}
