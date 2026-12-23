package uz.qmg.mediadownloader.security

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.core.content.edit
import java.security.GeneralSecurityException
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

enum class SecretId(val label: String, val help: String, val site: String) {
    PEXELS("Pexels", "Rasm va videolar, 4K gacha. Kalit bepul.", "https://www.pexels.com/api/"),
    PIXABAY("Pixabay", "Rasm va videolar. Kalit bepul.", "https://pixabay.com/api/docs/"),
    GEMINI("Google Gemini", "Qidiruv mavzusini AI bilan tushunish (ixtiyoriy).", "https://aistudio.google.com/apikey"),
    VIMEO("Vimeo", "O‘z videolaringizni rasmiy API orqali yuklash.", "https://developer.vimeo.com/apps"),
    X("X (Twitter)", "Postdagi mediani rasmiy API orqali olish.", "https://developer.x.com/"),
}

interface Secrets {
    fun get(id: SecretId): String?
}

/** API kalitlar Android Keystore'dagi AES-256-GCM kaliti bilan shifrlanadi; ochiq matn diskka yozilmaydi. */
class SecretStore(context: Context) : Secrets {
    private val sp = context.getSharedPreferences("secrets", Context.MODE_PRIVATE)
    private val saved = MutableStateFlow(SecretId.entries.filter { sp.contains(it.name) }.toSet())
    val configured: StateFlow<Set<SecretId>> = saved

    override fun get(id: SecretId): String? {
        val raw = sp.getString(id.name, null) ?: return null
        return try {
            val bytes = Base64.decode(raw, Base64.NO_WRAP)
            val cipher = Cipher.getInstance(ALGORITHM)
            cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes, 0, IV_SIZE))
            cipher.updateAAD(id.name.toByteArray())
            String(cipher.doFinal(bytes, IV_SIZE, bytes.size - IV_SIZE), Charsets.UTF_8)
        } catch (_: GeneralSecurityException) {
            put(id, null) // Keystore kaliti yo'qolgan: yozuvni tiklab bo'lmaydi
            null
        }
    }

    fun put(id: SecretId, value: String?) {
        val clean = value?.trim().orEmpty()
        if (clean.isEmpty()) {
            sp.edit { remove(id.name) }
            saved.value -= id
            return
        }
        val cipher = Cipher.getInstance(ALGORITHM)
        cipher.init(Cipher.ENCRYPT_MODE, key())
        cipher.updateAAD(id.name.toByteArray())
        val sealed = cipher.iv + cipher.doFinal(clean.toByteArray(Charsets.UTF_8))
        sp.edit { putString(id.name, Base64.encodeToString(sealed, Base64.NO_WRAP)) }
        saved.value += id
    }

    @Synchronized
    private fun key(): SecretKey {
        val store = KeyStore.getInstance(PROVIDER).apply { load(null) }
        (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, PROVIDER).run {
            init(
                KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                    .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                    .setKeySize(256)
                    .build(),
            )
            generateKey()
        }
    }

    private companion object {
        const val PROVIDER = "AndroidKeyStore"
        const val ALIAS = "qmg_secrets"
        const val ALGORITHM = "AES/GCM/NoPadding"
        const val IV_SIZE = 12
    }
}
