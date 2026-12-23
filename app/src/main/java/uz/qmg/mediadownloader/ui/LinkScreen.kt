package uz.qmg.mediadownloader.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.ContentPaste
import androidx.compose.material.icons.outlined.LinkOff
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.resolve.Platform
import uz.qmg.mediadownloader.resolve.Resolved
import uz.qmg.mediadownloader.resolve.Support
import uz.qmg.mediadownloader.security.UrlGuard

@Composable
fun LinkScreen(model: MainViewModel, folders: List<String>, go: (Tab) -> Unit) {
    val state by model.link.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    val submit = { focus.clearFocus(); keyboard?.hide(); model.resolveLink() }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 28.dp)) {
        item {
            ScreenTitle("Havola orqali yuklash", "Havolani joylang, qaysi sifatlar borligini tekshirib beramiz.")
            OutlinedTextField(
                state.text, model::setLink, Modifier.fillMaxWidth().testTag("link_field"), placeholder = { Text("https://…") }, singleLine = true, shape = controlShape,
                colors = fieldColors(), isError = state.error != null, supportingText = state.error?.let { { Text(it) } },
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri, imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = { submit() }),
                trailingIcon = {
                    if (state.text.isEmpty()) {
                        IconButton({ clipboard(context)?.let { model.setLink(UrlGuard.extract(it) ?: it) } ?: model.say("Buferda matn yo‘q") }) { Icon(Icons.Filled.ContentPaste, "Joylash") }
                    } else {
                        IconButton({ model.setLink("") }) { Icon(Icons.Filled.Close, "Tozalash") }
                    }
                },
            )
            Button({ submit() }, Modifier.padding(top = 10.dp).fillMaxWidth().height(54.dp).testTag("check"), enabled = state.text.isNotBlank() && !state.busy, shape = controlShape) { Text("Tekshirish") }
        }
        if (state.busy) item { Busy("Havola tekshirilmoqda…") }
        when (val result = state.result) {
            is Resolved.Ready -> {
                item {
                    Text(
                        result.platform.title + if (result.items.size > 1) ": ${result.items.size} ta media topildi" else "",
                        Modifier.padding(top = 22.dp, bottom = 10.dp), color = Palette.Lilac, style = MaterialTheme.typography.titleSmall,
                    )
                }
                items(result.items, key = { it.id }) { MediaDetail(it, folders, model, Modifier.padding(bottom = 26.dp)) }
            }
            is Resolved.Info -> item { InfoCard(result, go) }
            null -> if (!state.busy) {
                item { Text("Platformalar holati", Modifier.padding(top = 26.dp, bottom = 4.dp), style = MaterialTheme.typography.titleLarge) }
                items(Platform.entries) { PlatformRow(it) }
            }
        }
    }
}

@Composable
private fun InfoCard(info: Resolved.Info, go: (Tab) -> Unit) = Column(
    Modifier.padding(top = 22.dp).fillMaxWidth().clip(cardShape).background(Palette.Graphite).padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp),
) {
    if (info.thumbUrl != null) Thumb(info.thumbUrl, MediaKind.VIDEO, Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(controlShape))
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Icon(Icons.Outlined.LinkOff, null, tint = Palette.Warn)
        Text("${info.platform.title}: yuklab bo‘lmaydi", style = MaterialTheme.typography.titleMedium)
    }
    if (info.title != null) Text(info.title, style = MaterialTheme.typography.bodyLarge, maxLines = 3)
    if (info.author != null) Text(info.author, color = Palette.Muted, style = MaterialTheme.typography.bodySmall)
    Text(info.reason, color = Palette.Muted, style = MaterialTheme.typography.bodyMedium)
    if (info.needsKey != null) Button({ go(Tab.SETTINGS) }, shape = controlShape) { Text("Kalit kiritish") }
}

@Composable
private fun PlatformRow(platform: Platform) = Column {
    Row(Modifier.padding(top = 12.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(platform.title, Modifier.weight(1f), style = MaterialTheme.typography.titleSmall)
        Text(
            platform.support.label, style = MaterialTheme.typography.labelMedium,
            color = when (platform.support) {
                Support.FULL -> Palette.Good
                Support.PARTIAL, Support.API_KEY -> Palette.Warn
                Support.INFO -> Palette.Bad
            },
        )
    }
    Text(platform.note, Modifier.padding(top = 3.dp, bottom = 12.dp), color = Palette.Muted, style = MaterialTheme.typography.bodySmall)
    HorizontalDivider(color = Palette.GraphiteHigh)
}
