package uz.qmgempire.esimda.data

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.store by preferencesDataStore("sozlamalar")

data class Settings(
    val onboarded: Boolean = false, val privacy: Boolean = false, val animations: Boolean = true, val secureScreen: Boolean = false,
    val appLock: Boolean = false, val autoSnapshot: Boolean = false, val destination: String? = null, val rootAllowed: Boolean = false,
)

class Prefs(private val ctx: Context) {
    companion object {
        val ONBOARDED = booleanPreferencesKey("onboarded")
        val PRIVACY = booleanPreferencesKey("privacy")
        val ANIMATIONS = booleanPreferencesKey("animations")
        val SECURE = booleanPreferencesKey("secure_screen")
        val LOCK = booleanPreferencesKey("app_lock")
        val AUTO = booleanPreferencesKey("auto_snapshot")
        val DEST = stringPreferencesKey("destination")
        val ROOT = booleanPreferencesKey("root_allowed")
    }

    val flow: Flow<Settings> = ctx.store.data.map { p ->
        Settings(p[ONBOARDED] ?: false, p[PRIVACY] ?: false, p[ANIMATIONS] ?: true, p[SECURE] ?: false, p[LOCK] ?: false, p[AUTO] ?: false, p[DEST], p[ROOT] ?: false)
    }

    suspend fun <T> set(key: Preferences.Key<T>, value: T?) { ctx.store.edit { if (value == null) it.remove(key) else it[key] = value } }
}
