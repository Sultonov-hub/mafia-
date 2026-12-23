package uz.qmg.mediadownloader.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.outlined.SearchOff
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.resolve.qualityLabel
import uz.qmg.mediadownloader.search.SourceState

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun SearchScreen(model: MainViewModel, folders: List<String>, go: (Tab) -> Unit) {
    val state by model.search.collectAsStateWithLifecycle()
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    var opened by remember { mutableStateOf<MediaItem?>(null) }
    val submit = { focus.clearFocus(); keyboard?.hide(); model.search() }

    LazyVerticalGrid(
        GridCells.Adaptive(156.dp), Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 28.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column {
                ScreenTitle("AI qidiruv", "O‘zbekcha yozing. Faqat ochiq litsenziyali manbalardan izlaymiz.")
                OutlinedTextField(
                    state.text, model::setQuery, Modifier.fillMaxWidth().testTag("search_field"), placeholder = { Text("Masalan: 4K tog‘ videosi") }, singleLine = true,
                    shape = controlShape, colors = fieldColors(), keyboardActions = KeyboardActions(onSearch = { submit() }),
                    keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Search),
                    trailingIcon = { IconButton({ submit() }) { Icon(Icons.Filled.Search, "Qidirish", tint = Palette.Lilac) } },
                )
                Row(Modifier.padding(top = 8.dp).horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    MediaKind.entries.forEach { kind -> FilterChip(state.kind == kind, { model.setKind(if (state.kind == kind) null else kind) }, { Text(if (kind == MediaKind.IMAGE) "Rasmlar" else "Videolar") }) }
                    Quality.entries.drop(1).forEach { q -> FilterChip(state.quality == q, { model.setQuality(if (state.quality == q) Quality.ANY else q) }, { Text(q.label) }) }
                }
                if (state.terms.isNotEmpty()) Understanding(state, go)
            }
        }
        if (state.busy) item(span = { GridItemSpan(maxLineSpan) }) { Busy("Manbalardan qidirilmoqda…") }
        else if (state.terms.isEmpty()) item(span = { GridItemSpan(maxLineSpan) }) {
            Column {
                Text("Mavzudan boshlang", Modifier.padding(top = 12.dp, bottom = 6.dp), style = MaterialTheme.typography.titleMedium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { topics.forEach { topic -> AssistChip({ model.search(topic) }, { Text(topic) }) } }
            }
        }
        else if (state.items.isEmpty()) item(span = { GridItemSpan(maxLineSpan) }) {
            EmptyState(
                Icons.Outlined.SearchOff, "Hech narsa topilmadi",
                if (state.quality != Quality.ANY) "${state.quality.label} sifatida natija yo‘q. Sifat filtrini olib ko‘ring." else "Boshqacharoq yozib ko‘ring yoki Sozlamalarda qo‘shimcha manba kalitini kiriting.",
            )
        }
        items(state.items, key = { it.id }) { item -> ResultCard(item) { opened = item } }
        if (state.items.isNotEmpty() && state.canLoadMore) item(span = { GridItemSpan(maxLineSpan) }, key = "more") {
            if (state.loadingMore) Busy("Yana yuklanmoqda…")
            else Button(model::loadMore, Modifier.fillMaxWidth().padding(top = 8.dp), shape = controlShape, colors = quietButton()) { Text("Yana ko‘rsatish") }
        }
    }

    opened?.let { item ->
        ModalBottomSheet({ opened = null }, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true), containerColor = Palette.Graphite) {
            MediaDetail(item, folders, model, Modifier.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).padding(bottom = 24.dp).navigationBarsPadding()) { opened = null }
        }
    }
}

/** So'rov qanday tushunilgani va har bir manbaning holati. */
@Composable
private fun Understanding(state: SearchState, go: (Tab) -> Unit) = Column(Modifier.padding(top = 10.dp)) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Icon(Icons.Filled.AutoAwesome, null, tint = Palette.Lilac)
        Text("Tushunildi: ${state.terms}", style = MaterialTheme.typography.titleSmall)
    }
    if (state.sources.isNotEmpty()) {
        Text(
            state.sources.filterValues { it !is SourceState.NeedsKey }.entries.joinToString("\n") { (name, s) -> if (s is SourceState.Ok) "$name: ${s.count} ta" else "$name: ${(s as SourceState.Failed).reason}" },
            Modifier.padding(top = 6.dp), color = Palette.Muted, style = MaterialTheme.typography.bodySmall,
        )
        val missing = state.sources.filterValues { it is SourceState.NeedsKey }.keys
        if (missing.isNotEmpty()) TextButton({ go(Tab.SETTINGS) }, contentPadding = PaddingValues(0.dp)) { Text("${missing.joinToString(" va ")} uchun bepul kalit qo‘shish", color = Palette.Lilac) }
    }
}

@Composable
private fun ResultCard(item: MediaItem, onClick: () -> Unit) = Box(
    Modifier.aspectRatio(1f).clip(cardShape).background(Palette.Graphite).clickable(onClick = onClick).testTag("result").semantics(mergeDescendants = true) { contentDescription = item.title },
) {
    Thumb(item.thumbUrl, item.kind, Modifier.fillMaxSize())
    Row(Modifier.align(Alignment.BottomStart).padding(8.dp), horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        val quality = item.qualityLabel()
        if (quality.isNotEmpty()) Tag(quality)
        if (item.durationSec > 0) Tag(duration(item.durationSec), Palette.Text)
    }
    if (item.kind == MediaKind.VIDEO) Icon(Icons.Filled.PlayArrow, "Video", Modifier.align(Alignment.TopEnd).padding(8.dp).clip(controlShape).background(Palette.Ink.copy(alpha = 0.7f)).padding(4.dp))
}
