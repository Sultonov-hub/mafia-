package uz.qmg.mediadownloader.data

import android.content.Context
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

data class Prefs(val parallel: Int = 3, val retries: Int = 5, val wifiOnly: Boolean = false)

class Settings(context: Context) {
    private val sp = context.getSharedPreferences("prefs", Context.MODE_PRIVATE)
    private val state = MutableStateFlow(
        Prefs(sp.getInt("parallel", 3).coerceIn(1, 5), sp.getInt("retries", 5).coerceIn(0, 10), sp.getBoolean("wifiOnly", false)),
    )
    val prefs: StateFlow<Prefs> = state

    fun update(change: (Prefs) -> Prefs) {
        val next = change(state.value)
        state.value = next
        sp.edit { putInt("parallel", next.parallel).putInt("retries", next.retries).putBoolean("wifiOnly", next.wifiOnly) }
    }
}
