package uz.qmg.mediadownloader

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import uz.qmg.mediadownloader.security.UrlGuard
import uz.qmg.mediadownloader.ui.AppShell
import uz.qmg.mediadownloader.ui.MainViewModel
import uz.qmg.mediadownloader.ui.QmgTheme
import uz.qmg.mediadownloader.ui.Tab

class MainActivity : ComponentActivity() {
    private val model: MainViewModel by viewModels()
    private var requested by mutableStateOf<Tab?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val dark = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT)
        enableEdgeToEdge(dark, dark)
        if (savedInstanceState == null) read(intent)
        setContent { QmgTheme { AppShell(model, requested) { requested = null } } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        read(intent)
    }

    /** "Ulashish" orqali kelgan havola faqat maydonga qo'yiladi; yuklash foydalanuvchi tugmani bosgach boshlanadi. */
    private fun read(intent: Intent) {
        if (intent.action == Intent.ACTION_SEND) {
            val shared = intent.getStringExtra(Intent.EXTRA_TEXT)?.take(4000) ?: return
            model.setLink(UrlGuard.extract(shared) ?: shared)
            requested = Tab.LINK
        } else {
            requested = Tab.entries.firstOrNull { it.name.equals(intent.getStringExtra(EXTRA_TAB), ignoreCase = true) }
        }
    }

    companion object { const val EXTRA_TAB = "tab" }
}
