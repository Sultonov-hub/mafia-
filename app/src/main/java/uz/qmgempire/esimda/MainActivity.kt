package uz.qmgempire.esimda

import android.app.KeyguardManager
import android.os.Bundle
import android.os.SystemClock
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import uz.qmgempire.esimda.core.Platform
import uz.qmgempire.esimda.core.RecKind
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.ui.*

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(SystemBarStyle.dark(0), SystemBarStyle.dark(0))
        setContent {
            val vm: MainVm = viewModel()
            val s by vm.settings.collectAsStateWithLifecycle()
            LaunchedEffect(s?.secureScreen) { if (s?.secureScreen == true) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE) else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE) }
            EsimdaTheme(s?.animations != false) {
                CompositionLocalProvider(LocalContentColor provides C.Text) {
                    Box(Modifier.fillMaxSize().background(C.Bg)) { s?.let { AppLock(it.appLock) { Screens(vm, rememberNavController()) } } }
                }
            }
        }
    }
}

/** Ekran bo'yicha o'tishlar. Ketma-ket ikki marta bosilganda bitta ekran ochiladi. */
class Nav(private val c: NavHostController) {
    fun go(route: String) = c.navigate(route) { launchSingleTop = true }
    fun back() { if (!c.popBackStack()) go("home") }
    fun home() = c.navigate("home") { popUpTo(c.graph.id) { inclusive = true } }
    fun swap(route: String) { c.popBackStack(); go(route) }
}

@Composable
private fun Screens(vm: MainVm, c: NavHostController) {
    val nav = remember(c) { Nav(c) }
    val motion = LocalMotion.current
    NavHost(c, "splash", enterTransition = { if (motion) fadeIn(tween(220)) + slideInHorizontally(tween(260)) { it / 10 } else fadeIn(tween(0)) }, exitTransition = { fadeOut(tween(if (motion) 160 else 0)) },
        popEnterTransition = { fadeIn(tween(if (motion) 200 else 0)) }, popExitTransition = { fadeOut(tween(if (motion) 160 else 0)) }) {
        composable("splash") { SplashScreen(vm, nav) }
        composable("welcome") { WelcomeScreen(nav) }
        composable("privacy") { PrivacyScreen(vm, nav) }
        composable("permissions") { PermissionScreen(vm, nav) }
        composable("home") { DashboardScreen(vm, nav) }
        composable("mode") { ModeScreen(nav) }
        composable("quick") { ScanSetupScreen(vm, nav, deep = false) }
        composable("deep") { ScanSetupScreen(vm, nav, deep = true) }
        composable("root") { RootScreen(vm, nav) }
        composable("progress") { ProgressScreen(vm, nav) }
        composable("found") { FoundScreen(vm, nav) }
        composable("preview/{id}") { PreviewScreen(vm, nav, it.arguments!!.getString("id")!!.toLong()) }
        composable("confirm") { ConfirmScreen(vm, nav) }
        composable("results/{batch}") { ResultsScreen(vm, nav, it.arguments!!.getString("batch")!!.toLong()) }
        composable("history") { HistoryScreen(vm, nav) }
        composable("old") { OldMediaScreen(nav) }
        composable("ai") { AiScreen(vm, nav) }
        composable("social/{p}") { SocialScreen(vm, nav, Platform.valueOf(it.arguments!!.getString("p")!!)) }
        composable("chat/{id}") { ChatScreen(vm, nav, it.arguments!!.getString("id")!!.toLong()) }
        composable("records/{k}") { RecordsScreen(vm, nav, RecKind.valueOf(it.arguments!!.getString("k")!!)) }
        composable("settings") { SettingsScreen(vm, nav) }
        composable("security") { SecurityScreen(vm, nav) }
        composable("about") { AboutScreen(vm, nav) }
    }
}

@Composable
private fun AppLock(enabled: Boolean, content: @Composable () -> Unit) {
    val ctx = LocalContext.current
    val km = ctx.getSystemService(KeyguardManager::class.java)
    var open by remember { mutableStateOf(!enabled) }
    var left by remember { mutableStateOf(0L) }
    var asked by remember { mutableStateOf(false) }
    val ask = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { if (it.resultCode == android.app.Activity.RESULT_OK) open = true }
    fun unlock() {
        // Telefon qulfi olib tashlangan bo'lsa, foydalanuvchini tashqarida qoldirmaymiz
        @Suppress("DEPRECATION") val i = km.createConfirmDeviceCredentialIntent(t("ESIMDA qulflangan"), t("Davom etish uchun telefon qulfini oching"))
        if (i == null) open = true else ask.launch(i)
    }
    LifecycleEventEffect(Lifecycle.Event.ON_STOP) { left = SystemClock.elapsedRealtime() }
    LifecycleEventEffect(Lifecycle.Event.ON_START) { if (enabled && left > 0 && SystemClock.elapsedRealtime() - left > 60_000) { open = false; asked = false } }
    LaunchedEffect(open) { if (enabled && !open && !asked) { asked = true; unlock() } }
    if (open || !enabled) content() else Column(Modifier.fillMaxSize().backdrop().padding(32.dp), Arrangement.spacedBy(18.dp, Alignment.CenterVertically), Alignment.CenterHorizontally) {
        MemoryCore(Modifier.padding(horizontal = 48.dp))
        Text(t("ESIMDA qulflangan"), style = MaterialTheme.typography.headlineSmall)
        NeonButton(t("Qulfni ochish"), icon = Icons.Rounded.Lock) { unlock() }
    }
}
