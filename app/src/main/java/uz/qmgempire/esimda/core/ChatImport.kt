package uz.qmgempire.esimda.core

import com.google.gson.stream.JsonReader
import com.google.gson.stream.JsonToken
import java.io.InputStream
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

enum class Platform(val title: String) { TELEGRAM("Telegram"), INSTAGRAM("Instagram"), WHATSAPP("WhatsApp") }

data class Msg(val sender: String, val time: Long, val text: String, val media: String? = null)

/** Import natijasi qabul qiluvchisi: katta eksportlar xotiraga to'liq yuklanmasligi uchun oqim tarzida beriladi. */
interface ChatSink {
    fun chat(title: String, key: String)
    fun message(m: Msg)
}

object ChatImport {
    /** Arxiv qaysi ilovaniki ekanini fayl nomlaridan aniqlaydi. */
    fun detect(a: Archive): Platform? {
        val p = a.entries.map { it.path.lowercase() }
        return when {
            p.any { it.endsWith("result.json") || Regex("(^|/)messages\\d*\\.html$").containsMatchIn(it) && "inbox" !in it } -> Platform.TELEGRAM
            p.any { Regex("(^|/)messages/(inbox|message_requests)/").containsMatchIn(it) || "instagram" in it || Regex("(^|/)media/(posts|stories|reels|archived_posts|recently_deleted)").containsMatchIn(it) } -> Platform.INSTAGRAM
            p.any { it.endsWith("_chat.txt") || "whatsapp" in it } || (p.count { it.endsWith(".txt") } == 1 && p.any { Regex("(img|vid|ptt|aud|stk)-\\d{8}-wa\\d+").containsMatchIn(it) }) -> Platform.WHATSAPP
            else -> null
        }
    }

    fun read(platform: Platform, a: Archive, sink: ChatSink) = when (platform) {
        Platform.TELEGRAM -> telegram(a, sink)
        Platform.INSTAGRAM -> instagram(a, sink)
        Platform.WHATSAPP -> whatsapp(a, sink)
    }

    // ---- Telegram Desktop ----

    private fun telegram(a: Archive, sink: ChatSink) {
        val json = a.entries.filter { it.name == "result.json" }
        json.forEach { e -> a.open(e).use { telegramJson(it, e.path.substringBeforeLast("result.json"), sink) } }
        if (json.isNotEmpty()) return
        a.entries.filter { Regex("messages\\d*\\.html").matches(it.name) }.groupBy { it.path.substringBeforeLast('/', "") }.forEach { (dir, pages) ->
            var started = false
            pages.sortedBy { it.name.filter(Char::isDigit).toIntOrNull() ?: 1 }.forEach { page ->
                val html = a.open(page).use { it.readBytes().decodeToString() }
                if (!started) { sink.chat(telegramTitle(html).ifBlank { dir.substringAfterLast('/').ifBlank { "Telegram suhbati" } }, "tg:$dir"); started = true }
                telegramHtml(html, if (dir.isEmpty()) "" else "$dir/", sink)
            }
        }
    }

    fun telegramJson(input: InputStream, base: String, sink: ChatSink) {
        val r = JsonReader(input.reader())
        var name = ""; var id = ""
        var opened = false
        r.obj { k ->
            when (k) {
                "name" -> name = r.str()
                "id" -> id = r.str()
                "messages" -> { sink.chat(name.ifBlank { "Telegram suhbati" }, "tg:$id"); opened = true; tgMessages(r, base, sink) }
                "chats", "left_chats" -> r.obj { if (it == "list") r.arr { tgChat(r, base, sink) } else r.skipValue() }
                else -> r.skipValue()
            }
        }
        if (!opened && name.isNotBlank()) sink.chat(name, "tg:$id")
    }

    private fun tgChat(r: JsonReader, base: String, sink: ChatSink) {
        var name = ""; var type = ""; var id = ""
        r.obj { k ->
            when (k) {
                "name" -> name = r.str()
                "type" -> type = r.str()
                "id" -> id = r.str()
                "messages" -> { sink.chat(name.ifBlank { if (type == "saved_messages") "Saqlangan xabarlar" else "O‘chirilgan akkaunt" }, "tg:$id"); tgMessages(r, base, sink) }
                else -> r.skipValue()
            }
        }
    }

    private fun tgMessages(r: JsonReader, base: String, sink: ChatSink) = r.arr {
        var time = 0L; var iso = ""; var from = ""; var text = ""; var media: String? = null; var service = false; var action = ""
        r.obj { k ->
            when (k) {
                "date" -> iso = r.str()
                "date_unixtime" -> time = (r.str().toLongOrNull() ?: 0) * 1000
                "type" -> service = r.str() == "service"
                "from", "actor" -> from = r.str()
                "action" -> action = r.str()
                "text" -> text = tgText(r)
                "photo", "file" -> r.str().let { if (it.isNotBlank() && !it.startsWith("(")) media = base + it }
                else -> r.skipValue()
            }
        }
        if (time == 0L) time = runCatching { LocalDateTime.parse(iso).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli() }.getOrDefault(0)
        if (service && text.isBlank()) text = "· $action ·"
        if (text.isNotBlank() || media != null) sink.message(Msg(from.ifBlank { "Noma’lum" }, time, text, media))
    }

    private fun tgText(r: JsonReader): String = if (r.peek() != JsonToken.BEGIN_ARRAY) r.str() else buildString {
        r.arr { if (r.peek() == JsonToken.BEGIN_OBJECT) r.obj { if (it == "text") append(r.str()) else r.skipValue() } else append(r.str()) }
    }

    private fun telegramTitle(html: String) = Regex("""class="page_header.*?<div class="text bold">\s*(.*?)\s*</div>""", RegexOption.DOT_MATCHES_ALL).find(html)?.groupValues?.get(1)?.let(::plain).orEmpty()
    private val tgDate = DateTimeFormatter.ofPattern("dd.MM.yyyy HH:mm:ss")

    fun telegramHtml(html: String, base: String, sink: ChatSink) {
        var from = ""
        html.split("<div class=\"message ").drop(1).filter { it.startsWith("default") }.forEach { block ->
            fun part(re: String) = Regex(re, RegexOption.DOT_MATCHES_ALL).find(block)?.groupValues?.get(1)
            part("""<div class="from_name">\s*(.*?)\s*</div>""")?.let { from = plain(it.substringBefore("<span")) }
            val time = part("""date details" title="(\d\d\.\d\d\.\d{4} \d\d:\d\d:\d\d)""")?.let { LocalDateTime.parse(it, tgDate).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli() } ?: 0
            val text = part("""<div class="text">\s*(.*?)\s*</div>""")?.let(::plain).orEmpty()
            val media = part("""href="((?:photos|video_files|voice_messages|round_video_messages|files|stickers)/[^"]+)"""")?.let { base + plain(it) }
            if (text.isNotBlank() || media != null) sink.message(Msg(from.ifBlank { "Noma’lum" }, time, text, media))
        }
    }

    private fun plain(html: String) = html.replace(Regex("<br\\s*/?>"), "\n").replace(Regex("<[^>]+>"), "")
        .replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&apos;", "'").replace("&nbsp;", " ")
        .replace(Regex("&#(\\d+);")) { String(Character.toChars(it.groupValues[1].toInt())) }.replace("&amp;", "&").trim()

    // ---- Instagram "Account Information" ----

    private fun instagram(a: Archive, sink: ChatSink) {
        a.entries.filter { Regex("(^|/)messages/(inbox|message_requests)/[^/]+/message_\\d+\\.json$").containsMatchIn(it.path) }
            .groupBy { it.path.substringBeforeLast('/') }.forEach { (dir, parts) ->
                val all = ArrayList<Msg>()
                var title = ""
                val root = dir.substringBefore("your_instagram_activity/", dir.substringBefore("messages/"))
                parts.forEach { e -> a.open(e).use { s -> instagramJson(s, root, { title = it }, all::add) } }
                sink.chat(title.ifBlank { dir.substringAfterLast('/').substringBeforeLast('_') }, "ig:$dir")
                all.sortedBy { it.time }.forEach(sink::message)
            }
    }

    fun instagramJson(input: InputStream, root: String, title: (String) -> Unit, out: (Msg) -> Unit) {
        val r = JsonReader(input.reader())
        r.obj { k ->
            when (k) {
                "title" -> title(unmojibake(r.str()))
                "messages" -> r.arr {
                    var from = ""; var time = 0L; var text = ""; val media = ArrayList<String>()
                    r.obj { m ->
                        when (m) {
                            "sender_name" -> from = unmojibake(r.str())
                            "timestamp_ms" -> time = r.str().toLongOrNull() ?: 0
                            "content" -> text = unmojibake(r.str())
                            "photos", "videos", "audio_files" -> r.arr { r.obj { if (it == "uri") media += root + r.str() else r.skipValue() } }
                            "share" -> r.obj { if (it == "link") text = listOf(text, r.str()).filter(String::isNotBlank).joinToString("\n") else r.skipValue() }
                            else -> r.skipValue()
                        }
                    }
                    if (media.isEmpty()) { if (text.isNotBlank()) out(Msg(from, time, text)) } else media.forEachIndexed { i, p -> out(Msg(from, time, if (i == 0) text else "", p)) }
                }
                else -> r.skipValue()
            }
        }
    }

    /** Instagram UTF-8 baytlarini Latin-1 sifatida yozadi — asl matnni qaytaramiz. */
    fun unmojibake(s: String): String {
        if (s.any { it.code > 0xFF } || s.none { it.code > 0x7F }) return s
        val fixed = String(s.toByteArray(Charsets.ISO_8859_1), Charsets.UTF_8)
        return if ('\uFFFD' in fixed) s else fixed
    }

    // ---- WhatsApp "Chatni eksport qilish" ----

    private fun whatsapp(a: Archive, sink: ChatSink) = a.entries.filter { it.name.endsWith(".txt", true) }.forEach { e ->
        val names = a.entries.associate { it.name to it.path }
        val title = Regex("""(?:WhatsApp[^/]*?(?:with|с|bilan)\s+)(.+)\.txt$""", RegexOption.IGNORE_CASE).find(e.name)?.groupValues?.get(1) ?: e.name.removeSuffix(".txt").trim('_').ifBlank { "chat" }.let { if (it == "chat") "WhatsApp suhbati" else it }
        sink.chat(title, "wa:${e.path}")
        a.open(e).use { whatsappText(it, names::get, sink::message) }
    }

    private val waLine = Regex("""^\[?(\d{1,4})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp]\.?\s?[Mm]\.?)?\]?(?:\s+[-–]\s+|\s+)(.*)$""")
    private val waFile = Regex("""((?:IMG|VID|PTT|AUD|STK|DOC)-\d{8}-WA\d+\.\w+|\d{8}-[A-Z]+-\d{4}-\d\d-\d\d-\d\d-\d\d-\d\d\.\w+)""")

    fun whatsappText(input: InputStream, media: (String) -> String?, out: (Msg) -> Unit) {
        val lines = input.bufferedReader().readLines().map { it.replace(Regex("[\u200E\u200F\u202A-\u202E]"), "").replace('\u202F', ' ').replace('\u00A0', ' ') }
        val heads = lines.map(waLine::find)
        // Oy va kun tartibini butun fayl bo'yicha aniqlaymiz: 12 dan katta raqam oy bo'la olmaydi
        val monthFirst = heads.any { h -> h != null && h.groupValues[2].toInt() > 12 }
        var cur: Msg? = null
        fun flush() { cur?.let { m -> val f = waFile.find(m.text)?.value ?: Regex("""<[^:<>]+:\s*([^<>]+\.\w+)>""").find(m.text)?.groupValues?.get(1); out(m.copy(text = m.text.trim(), media = f?.let(media))) } }
        lines.forEachIndexed { i, line ->
            val g = heads[i]?.groupValues
            if (g == null) { cur = cur?.let { it.copy(text = it.text + "\n" + line) }; return@forEachIndexed }
            val yearFirst = g[1].length == 4
            val y = (if (yearFirst) g[1] else g[3]).toInt().let { if (it < 100) 2000 + it else it }
            val month = (if (yearFirst) g[2] else if (monthFirst) g[1] else g[2]).toInt()
            val day = (if (yearFirst) g[3] else if (monthFirst) g[2] else g[1]).toInt()
            var h = g[4].toInt()
            if (g[7].startsWith("p", true) && h < 12) h += 12 else if (g[7].startsWith("a", true) && h == 12) h = 0
            val time = runCatching { LocalDateTime.of(y, month, day, h, g[5].toInt(), g[6].toIntOrNull() ?: 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli() }.getOrNull()
            if (time == null) { cur = cur?.let { it.copy(text = it.text + "\n" + line) }; return@forEachIndexed }
            flush()
            val at = g[8].indexOf(": ")
            cur = if (at in 1..60) Msg(g[8].take(at), time, g[8].drop(at + 2)) else Msg("WhatsApp", time, g[8])
        }
        flush()
    }

    // ---- JSON yordamchilari ----
    private inline fun JsonReader.obj(body: (String) -> Unit) { if (peek() != JsonToken.BEGIN_OBJECT) { skipValue(); return }; beginObject(); while (hasNext()) body(nextName()); endObject() }
    private inline fun JsonReader.arr(body: () -> Unit) { if (peek() != JsonToken.BEGIN_ARRAY) { skipValue(); return }; beginArray(); while (hasNext()) body(); endArray() }
    private fun JsonReader.str(): String = when (peek()) {
        JsonToken.STRING, JsonToken.NUMBER -> nextString()
        JsonToken.BOOLEAN -> nextBoolean().toString()
        else -> { skipValue(); "" }
    }
}
