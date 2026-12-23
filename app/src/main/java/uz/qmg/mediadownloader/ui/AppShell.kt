package uz.qmg.mediadownloader.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Link
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.testTag
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import uz.qmg.mediadownloader.data.Status

enum class Tab(val label: String, val icon: ImageVector) {
    HOME("Bosh sahifa", Icons.Filled.Home),
    LINK("Havola", Icons.Filled.Link),
    SEARCH("AI qidiruv", Icons.Filled.AutoAwesome),
    DOWNLOADS("Yuklangan", Icons.Filled.Download),
    SETTINGS("Sozlama", Icons.Filled.Settings),
}

@Composable
fun AppShell(model: MainViewModel, requested: Tab?, onRequestDone: () -> Unit) {
    var tab by rememberSaveable { mutableStateOf(Tab.HOME) }
    LaunchedEffect(requested) {
        if (requested != null) {
            tab = requested
            onRequestDone()
        }
    }
    BackHandler(enabled = tab != Tab.HOME) { tab = Tab.HOME }

    val focus = LocalFocusManager.current
    val keyboard = LocalSoftwareKeyboardController.current
    val snackbar = remember { SnackbarHostState() }
    LaunchedEffect(Unit) { model.messages.collect { snackbar.currentSnackbarData?.dismiss(); snackbar.showSnackbar(it) } }
    val library by model.library.collectAsStateWithLifecycle()
    val live = library.active.count { it.status == Status.RUNNING || it.status == Status.QUEUED }
    val holder = rememberSaveableStateHolder()

    Scaffold(
        containerColor = Palette.Ink,
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            NavigationBar(containerColor = Palette.Graphite) {
                Tab.entries.forEach { item ->
                    NavigationBarItem(
                        selected = tab == item, onClick = { focus.clearFocus(); keyboard?.hide(); tab = item }, modifier = Modifier.testTag("tab_${item.name}"),
                        icon = {
                            BadgedBox(badge = { if (item == Tab.DOWNLOADS && live > 0) Badge(containerColor = Palette.Lilac, contentColor = Palette.Ink) { Text("$live") } }) {
                                Icon(item.icon, contentDescription = null)
                            }
                        },
                        label = { Text(item.label, style = MaterialTheme.typography.labelSmall, maxLines = 1) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Palette.Text, selectedTextColor = Palette.Text, indicatorColor = Palette.Violet,
                            unselectedIconColor = Palette.Muted, unselectedTextColor = Palette.Muted,
                        ),
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding()) {
            AnimatedContent(tab, transitionSpec = { fadeIn(tween(180)) togetherWith fadeOut(tween(90)) }, label = "tab") { current ->
                holder.SaveableStateProvider(current.name) {
                    when (current) {
                        Tab.HOME -> HomeScreen(model, library) { tab = it }
                        Tab.LINK -> LinkScreen(model, library.folders) { tab = it }
                        Tab.SEARCH -> SearchScreen(model, library.folders) { tab = it }
                        Tab.DOWNLOADS -> DownloadsScreen(model, library) { tab = it }
                        Tab.SETTINGS -> SettingsScreen(model)
                    }
                }
            }
        }
    }
}
