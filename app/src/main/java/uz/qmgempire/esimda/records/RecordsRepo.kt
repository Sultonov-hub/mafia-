package uz.qmgempire.esimda.records

import android.Manifest
import android.content.ContentProviderOperation
import android.content.ContentValues
import android.content.Context
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.ContactsContract.CommonDataKinds.Email
import android.provider.ContactsContract.CommonDataKinds.Phone
import android.provider.ContactsContract.CommonDataKinds.StructuredName
import android.provider.Telephony
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.ByteArrayOutputStream
import java.io.File
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.core.Rec
import uz.qmgempire.esimda.core.RecKind
import uz.qmgempire.esimda.core.Records
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.scan.Access

/**
 * Android oddiy ilovaga o'chirilgan SMS/qo'ng'iroqni bermaydi. Shuning uchun haqiqiy yechim:
 * ESIMDA o'zining shifrlangan arxivini yuritadi va keyin nima o'chirilganini solishtirib topadi.
 */
class RecordsRepo(private val ctx: Context) {
    data class View(val current: List<Rec>, val missing: List<Rec>, val archived: Int, val archivedAt: Long, val synced: List<Rec> = emptyList())

    private val lock = Mutex()

    fun readPermission(k: RecKind) = when (k) { RecKind.SMS -> Manifest.permission.READ_SMS; RecKind.CONTACT -> Manifest.permission.READ_CONTACTS; RecKind.CALL -> Manifest.permission.READ_CALL_LOG }
    fun writePermission(k: RecKind) = when (k) { RecKind.SMS -> null; RecKind.CONTACT -> Manifest.permission.WRITE_CONTACTS; RecKind.CALL -> Manifest.permission.WRITE_CALL_LOG }
    fun allowed(k: RecKind) = Access.has(ctx, readPermission(k))

    suspend fun load(k: RecKind): View = withContext(Dispatchers.IO) {
        val now = current(k)
        val old = lock.withLock { archive(k) }
        val hidden = if (k == RecKind.CONTACT) Records.missing(deletedContacts(), now) else emptyList()
        val hiddenKeys = hidden.mapTo(HashSet()) { it.key }
        View(now, Records.missing(old, now).filter { it.key !in hiddenKeys }.sortedByDescending { it.date }, old.size, file(k).lastModified(), hidden)
    }

    /** Arxivga qo'shadi; ilgari saqlangan, keyin telefondan o'chirilgan yozuvlar arxivda qoladi. */
    suspend fun snapshot(k: RecKind): Int = withContext(Dispatchers.IO) { lock.withLock { Records.merge(archive(k), current(k)).also { save(k, it) }.size } }
    suspend fun snapshotAll() = RecKind.entries.filter(::allowed).forEach { snapshot(it) }
    suspend fun addToArchive(list: List<Rec>): Map<RecKind, Int> = withContext(Dispatchers.IO) { lock.withLock { list.groupBy { it.kind }.mapValues { (k, l) -> save(k, Records.merge(archive(k), l)); l.size } } }
    suspend fun allArchived(): List<Rec> = withContext(Dispatchers.IO) { lock.withLock { RecKind.entries.flatMap(::archive) } }
    fun dropArchive(k: RecKind) { file(k).delete() }
    fun archiveSize() = RecKind.entries.sumOf { file(it).length() }

    fun current(k: RecKind): List<Rec> = when (k) { RecKind.SMS -> sms(); RecKind.CONTACT -> contacts(); RecKind.CALL -> calls() }

    private fun names(): Map<String, String> = if (!allowed(RecKind.CONTACT)) emptyMap() else runCatching { contacts().flatMap { c -> c.number.lines().map { Rec.digits(it) to c.name } }.toMap() }.getOrDefault(emptyMap())

    private fun sms(): List<Rec> {
        val names = names()
        return ctx.contentResolver.query(Telephony.Sms.CONTENT_URI, arrayOf(Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE, Telephony.Sms.TYPE), null, null, "date DESC")?.use { c ->
            buildList { while (c.moveToNext()) { val n = c.getString(0).orEmpty(); add(Rec(RecKind.SMS, names[Rec.digits(n)].orEmpty(), n, c.getString(1).orEmpty(), c.getLong(2), c.getInt(3))) } }
        }.orEmpty()
    }

    private fun calls(): List<Rec> = ctx.contentResolver.query(CallLog.Calls.CONTENT_URI, arrayOf(CallLog.Calls.NUMBER, CallLog.Calls.CACHED_NAME, CallLog.Calls.DATE, CallLog.Calls.TYPE, CallLog.Calls.DURATION), null, null, "date DESC")?.use { c ->
        buildList { while (c.moveToNext()) add(Rec(RecKind.CALL, c.getString(1).orEmpty(), c.getString(0).orEmpty(), "", c.getLong(2), c.getInt(3), c.getLong(4))) }
    }.orEmpty()

    private class Card { var name = ""; val phones = LinkedHashSet<String>(); val mails = LinkedHashSet<String>() }
    private fun Map<Long, Card>.records() = values.filter { it.name.isNotBlank() || it.phones.isNotEmpty() }.map { Rec(RecKind.CONTACT, it.name.ifBlank { it.phones.first() }, it.phones.joinToString("\n"), it.mails.joinToString("\n")) }.sortedBy { it.name.lowercase() }

    private fun contacts(): List<Rec> {
        val map = LinkedHashMap<Long, Card>()
        ctx.contentResolver.query(ContactsContract.Data.CONTENT_URI, arrayOf(ContactsContract.Data.CONTACT_ID, ContactsContract.Data.DISPLAY_NAME_PRIMARY, ContactsContract.Data.MIMETYPE, ContactsContract.Data.DATA1), null, null, null)?.use { c ->
            while (c.moveToNext()) map.getOrPut(c.getLong(0)) { Card() }.apply { name = c.getString(1).orEmpty(); c.getString(3)?.let { v -> if (c.getString(2) == Phone.CONTENT_ITEM_TYPE) phones += v else if (c.getString(2) == Email.CONTENT_ITEM_TYPE) mails += v } }
        }
        return map.records()
    }

    /** O'chirilgan deb belgilangan, lekin hisob (Google) bilan hali sinxronlanmagani uchun bazada turgan kontaktlar. */
    private fun deletedContacts(): List<Rec> = runCatching {
        val map = LinkedHashMap<Long, Card>()
        ctx.contentResolver.query(ContactsContract.RawContactsEntity.CONTENT_URI, arrayOf(ContactsContract.RawContactsEntity._ID, ContactsContract.RawContactsEntity.MIMETYPE, ContactsContract.RawContactsEntity.DATA1), "${ContactsContract.RawContactsEntity.DELETED} = 1", null, null)?.use { c ->
            while (c.moveToNext()) map.getOrPut(c.getLong(0)) { Card() }.apply { c.getString(2)?.let { v -> when (c.getString(1)) { StructuredName.CONTENT_ITEM_TYPE -> name = v; Phone.CONTENT_ITEM_TYPE -> phones += v; Email.CONTENT_ITEM_TYPE -> mails += v } } }
        }
        map.records()
    }.getOrDefault(emptyList())

    /** Kontakt va qo'ng'iroqni telefonga qaytaradi. SMS'ni faqat asosiy SMS ilovasi yoza oladi. */
    suspend fun restore(list: List<Rec>): Int = withContext(Dispatchers.IO) {
        var n = 0
        list.forEach { r ->
            val ok = runCatching {
                when (r.kind) {
                    RecKind.CONTACT -> {
                        val ops = arrayListOf(ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI).withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, null).withValue(ContactsContract.RawContacts.ACCOUNT_NAME, null).build())
                        fun data(mime: String, vararg v: Pair<String, Any>) { ops += ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI).withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0).withValue(ContactsContract.Data.MIMETYPE, mime).apply { v.forEach { withValue(it.first, it.second) } }.build() }
                        data(StructuredName.CONTENT_ITEM_TYPE, StructuredName.DISPLAY_NAME to r.name)
                        r.number.lines().filter(String::isNotBlank).forEach { data(Phone.CONTENT_ITEM_TYPE, Phone.NUMBER to it, Phone.TYPE to Phone.TYPE_MOBILE) }
                        r.text.lines().filter(String::isNotBlank).forEach { data(Email.CONTENT_ITEM_TYPE, Email.ADDRESS to it, Email.TYPE to Email.TYPE_HOME) }
                        ctx.contentResolver.applyBatch(ContactsContract.AUTHORITY, ops).isNotEmpty()
                    }
                    RecKind.CALL -> ctx.contentResolver.insert(CallLog.Calls.CONTENT_URI, ContentValues().apply { put(CallLog.Calls.NUMBER, r.number); put(CallLog.Calls.DATE, r.date); put(CallLog.Calls.DURATION, r.duration); put(CallLog.Calls.TYPE, r.type); put(CallLog.Calls.NEW, 0); if (r.name.isNotBlank()) put(CallLog.Calls.CACHED_NAME, r.name) }) != null
                    RecKind.SMS -> error(t("SMS’ni qaytarib yozib bo‘lmaydi"))
                }
            }.getOrDefault(false)
            if (ok) n++
        }
        n
    }

    // ---- Shifrlangan arxiv: kalit Android Keystore ichida, uni telefondan chiqarib bo'lmaydi ----

    private fun file(k: RecKind) = File(ctx.noBackupFilesDir, "arxiv-${k.name}.bin")

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey("arxiv", null) as? SecretKey)?.let { return it }
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
            init(KeyGenParameterSpec.Builder("arxiv", KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).setKeySize(256).build())
        }.generateKey()
    }

    private fun archive(k: RecKind): List<Rec> {
        val raw = file(k).takeIf { it.exists() }?.readBytes() ?: return emptyList()
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, raw, 0, 12)) }
        return Records.read(c.doFinal(raw, 12, raw.size - 12).inputStream())
    }

    private fun save(k: RecKind, list: List<Rec>) {
        val plain = ByteArrayOutputStream().also { Records.write(list, it) }.toByteArray()
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key()) }
        val tmp = File(ctx.noBackupFilesDir, "arxiv.tmp")
        tmp.writeBytes(c.iv + c.doFinal(plain))
        check(tmp.renameTo(file(k))) { t("Arxiv saqlanmadi") }
    }

}
