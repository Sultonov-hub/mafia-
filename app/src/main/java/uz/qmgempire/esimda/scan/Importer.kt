package uz.qmgempire.esimda.scan

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.App
import uz.qmgempire.esimda.core.Archive
import uz.qmgempire.esimda.core.ChatImport
import uz.qmgempire.esimda.core.ChatSink
import uz.qmgempire.esimda.core.Msg
import uz.qmgempire.esimda.core.Platform
import uz.qmgempire.esimda.core.ZipArchive
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.ChatRow
import uz.qmgempire.esimda.data.EsimdaDao
import uz.qmgempire.esimda.data.Mode
import uz.qmgempire.esimda.data.MsgRow
import uz.qmgempire.esimda.data.Scheme

data class ImportResult(val platform: Platform?, val chats: Int, val messages: Int, val mediaFiles: Int)

class Importer(private val ctx: Context, private val dao: EsimdaDao) {
    fun name(uri: Uri): String = runCatching { ctx.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } }.getOrNull() ?: uri.lastPathSegment.orEmpty().substringAfterLast('/')

    fun keep(uri: Uri) { runCatching { ctx.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION) } }

    /** Ijtimoiy tarmoq eksporti: suhbatlar bazaga, media fayllar esa "Topilgan fayllar"ga tushadi. */
    suspend fun social(uri: Uri, tree: Boolean, expected: Platform): ImportResult = withContext(Dispatchers.IO) {
        keep(uri)
        val g = (ctx.applicationContext as App).graph
        val label = if (tree) uri.lastPathSegment.orEmpty().substringAfterLast(':') else name(uri)
        val lower = label.lowercase()
        if (Regex("\\.crypt\\d+$").containsMatchIn(lower)) error(t("Bu WhatsApp’ning shifrlangan zaxirasi. Uni faqat WhatsApp’ning o‘zi ochadi: ilovani qayta o‘rnatib, shu raqam bilan kiring va «Tiklash»ni bosing."))
        if (!tree && lower.endsWith(".txt") && expected == Platform.WHATSAPP) {
            val out = Collector(expected, uri.toString(), null)
            out.chat(label.removeSuffix(".txt").replace(Regex("^WhatsApp.*?(with|с|bilan) ", RegexOption.IGNORE_CASE), ""), "wa:$label")
            ctx.contentResolver.openInputStream(uri)!!.use { ChatImport.whatsappText(it, { null }, out::message) }
            out.finish()
            if (out.messages == 0) error(t("Bu matnda WhatsApp suhbati topilmadi."))
            return@withContext ImportResult(expected, out.chats, out.messages, 0)
        }
        val a: Archive = if (tree) TreeArchive(ctx, uri) else runCatching { ZipArchive(g.opener.channel(uri)) }.getOrElse { error(t("Bu ZIP arxiv emas yoki u buzilgan.")) }
        a.use {
            val found = ChatImport.detect(a)
            if (found != null && found != expected) error(t("Bu %s eksportiga o‘xshaydi. Uni o‘sha bo‘limda oching.", found.title))
            val out = Collector(expected, uri.toString(), a.takeIf { tree })
            if (found != null) ChatImport.read(found, a, out)
            out.finish()
            val media = a.entries.count { e -> uz.qmgempire.esimda.core.FileType.ofName(e.name)?.let { it.kind != uz.qmgempire.esimda.core.Kind.OTHER && it != uz.qmgempire.esimda.core.FileType.TXT } == true }
            if (out.chats == 0 && media == 0) error(t("Arxivda suhbat ham, media fayl ham topilmadi."))
            if (media > 0) g.jobs.startScan(ScanRequest(if (tree) Mode.FOLDER else Mode.IMPORT, uri = uri.toString(), name = "${expected.title} · $label"))
            ImportResult(found, out.chats, out.messages, media)
        }
    }

    private inner class Collector(val platform: Platform, val container: String, val tree: Archive?) : ChatSink {
        var chats = 0; var messages = 0
        private var chat = 0L
        private val buffer = ArrayList<MsgRow>()
        private val ids by lazy { tree?.entries?.associate { it.path to it.id }.orEmpty() }

        override fun chat(title: String, key: String): Unit = runBlocking {
            close()
            dao.chatId(platform, key)?.let { dao.dropMessages(it); dao.dropChat(it) } // qayta import nusxa ko'paytirmaydi
            chat = dao.addChat(ChatRow(platform = platform, key = key, title = title, importedAt = System.currentTimeMillis()))
            chats++
        }

        override fun message(m: Msg) {
            val media = m.media
            val row = MsgRow(chatId = chat, sender = m.sender, time = m.time, text = m.text)
            buffer += if (media == null) row else if (tree == null) row.copy(scheme = Scheme.ZIP, path = container, entry = media, media = media.substringAfterLast('/'))
            else ids[media]?.let { row.copy(scheme = Scheme.URI, path = it, media = media.substringAfterLast('/')) } ?: row.copy(media = media.substringAfterLast('/'))
            messages++
            if (buffer.size >= 500) runBlocking { flush() }
        }

        private suspend fun flush() { if (buffer.isNotEmpty()) { dao.addMessages(buffer.toList()); buffer.clear() } }
        private suspend fun close() { flush(); if (chat != 0L) dao.refreshChat(chat) }
        fun finish() = runBlocking { close() }
    }
}
