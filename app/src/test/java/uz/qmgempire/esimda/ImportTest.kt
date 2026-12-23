package uz.qmgempire.esimda

import java.io.ByteArrayOutputStream
import java.nio.file.Files
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import uz.qmgempire.esimda.core.*

class ImportTest {
    private class Sink : ChatSink {
        val chats = LinkedHashMap<String, ArrayList<Msg>>()
        override fun chat(title: String, key: String) { chats[title] = ArrayList() }
        override fun message(m: Msg) { chats.values.last() += m }
    }

    private fun zip(vararg files: Pair<String, String>): Archive {
        val f = Files.createTempFile("esimda", ".zip")
        ZipOutputStream(Files.newOutputStream(f)).use { z -> files.forEach { (n, t) -> z.putNextEntry(ZipEntry(n)); z.write(t.toByteArray()); z.closeEntry() } }
        return ZipArchive(Files.newByteChannel(f))
    }

    private fun import(a: Archive, expected: Platform) = Sink().also { assertEquals(expected, ChatImport.detect(a)); ChatImport.read(expected, a, it) }.chats

    @Test fun telegramJson() {
        val c = import(zip("DataExport/result.json" to """{"about":"x","chats":{"about":"y","list":[
            {"name":"Ali","type":"personal_chat","id":5,"messages":[
              {"id":1,"type":"service","date":"2024-01-02T10:00:00","date_unixtime":"1704171600","actor":"Ali","action":"phone_call","text":""},
              {"id":2,"type":"message","date_unixtime":"1704171660","from":"Ali","text":["Salom ",{"type":"bold","text":"do‘stim"}],"text_entities":[{"type":"plain","text":"z"}]},
              {"id":3,"type":"message","date_unixtime":"1704171670","from":"Men","photo":"chats/chat_1/photos/a.jpg","width":3,"text":""},
              {"id":4,"type":"message","date_unixtime":"1704171680","from":"Men","file":"(File not included. Change data exporting settings to download.)","text":"fayl"}]},
            {"type":"saved_messages","id":6,"messages":[{"id":9,"type":"message","date_unixtime":"1704171600","from":null,"text":"eslatma"}]}]}}"""), Platform.TELEGRAM)
        assertEquals(setOf("Ali", "Saqlangan xabarlar"), c.keys)
        val m = c["Ali"]!!
        assertEquals(listOf("· phone_call ·", "Salom do‘stim", "", "fayl"), m.map { it.text })
        assertEquals("DataExport/chats/chat_1/photos/a.jpg", m[2].media)
        assertEquals(null, m[3].media)
        assertEquals(1704171660000, m[1].time)
    }

    @Test fun telegramHtml() {
        val c = import(zip("e/messages.html" to """<div class="page_header"><div class="content"><div class="text bold">
Guruh &amp; do‘stlar
</div></div></div><div class="history"><div class="message service" id="message-1"><div class="body details">10 March</div></div>
<div class="message default clearfix" id="message12"><div class="body"><div class="pull_right date details" title="10.03.2023 14:22:11 UTC+05:00">14:22</div><div class="from_name">
Vali </div><div class="text">
Birinchi<br>qator &#39;x&#39;
</div></div></div>
<div class="message default clearfix joined" id="message13"><div class="body"><div class="pull_right date details" title="10.03.2023 14:23:11 UTC+05:00">14:23</div><div class="media_wrap clearfix"><a class="photo_wrap clearfix pull_left" href="photos/p1.jpg"></a></div></div></div>"""), Platform.TELEGRAM)
        val m = c["Guruh & do‘stlar"]!!
        assertEquals(listOf("Vali" to "Birinchi\nqator 'x'", "Vali" to ""), m.map { it.sender to it.text })
        assertEquals("e/photos/p1.jpg", m[1].media)
    }

    @Test fun instagramJson() {
        val moji = String("O‘zbek 😀".toByteArray(), Charsets.ISO_8859_1).map { if (it.code > 126) "\\u%04x".format(it.code) else it.toString() }.joinToString("")
        val c = import(zip("your_instagram_activity/messages/inbox/ali_17/message_1.json" to """{"participants":[{"name":"A"}],"messages":[
            {"sender_name":"Ali","timestamp_ms":2000,"content":"$moji"},
            {"sender_name":"Ali","timestamp_ms":1000,"photos":[{"uri":"your_instagram_activity/messages/inbox/ali_17/photos/1.jpg","creation_timestamp":1}]}],"title":"Ali"}""",
            "media/posts/202301/x.jpg" to "x"), Platform.INSTAGRAM)
        assertEquals(listOf("", "O‘zbek 😀"), c["Ali"]!!.map { it.text })
        assertEquals("your_instagram_activity/messages/inbox/ali_17/photos/1.jpg", c["Ali"]!![0].media)
    }

    @Test fun whatsappMatni() {
        val c = import(zip("WhatsApp Chat with Laylo.txt" to "05/11/2023, 9:05 PM - Messages are end-to-end encrypted\n05/13/2023, 12:01 AM - Laylo: Salom\nikkinchi qator: bor\n05/13/2023, 9:05\u202FPM - Men: IMG-20230513-WA0001.jpg (file attached)", "IMG-20230513-WA0001.jpg" to "x"), Platform.WHATSAPP)
        val m = c["Laylo"]!!
        assertEquals(3, m.size)
        assertEquals("Salom\nikkinchi qator: bor", m[1].text)
        assertEquals("IMG-20230513-WA0001.jpg", m[2].media)
        val t = Instant.ofEpochMilli(m[1].time).atZone(ZoneId.systemDefault())
        assertEquals(listOf(5, 13, 0, 1), listOf(t.monthValue, t.dayOfMonth, t.hour, t.minute))
        val ios = ArrayList<Msg>()
        ChatImport.whatsappText("[13.05.23, 21:05:07] Ali: \u200E<attached: 00000012-PHOTO-2023-05-13-21-05-07.jpg>".byteInputStream(), { it }, ios::add)
        assertEquals("00000012-PHOTO-2023-05-13-21-05-07.jpg", ios.single().media)
    }

    @Test fun notanishArxiv() = assertEquals(null, ChatImport.detect(zip("a/b.jpg" to "x", "readme.md" to "y")))

    @Test fun ochirilganYozuvlarTopiladi() {
        val ali = Rec(RecKind.CONTACT, "Ali", "+998 90 123-45-67"); val vali = Rec(RecKind.CONTACT, "Vali", "901112233\n712345678", "v@x.uz")
        val sms = Rec(RecKind.SMS, "Ali", "+998901234567", "Salom <\"&\">\n2-qator 😀", 1704171600123, 1)
        assertEquals(listOf(vali), Records.missing(listOf(ali, vali), listOf(ali.copy(number = "90 123 45 67"))))
        assertTrue(Records.missing(listOf(sms), listOf(sms.copy(date = 1704171600000))).isEmpty())
        val b = ByteArrayOutputStream(); Records.write(listOf(ali, vali, sms), b)
        assertEquals(listOf(ali, vali, sms), Records.read(b.toByteArray().inputStream()))
        assertEquals(listOf(vali), Records.fromVCard(Records.toVCard(listOf(vali))))
        assertEquals(listOf(sms), Records.fromXml(Records.toXml(listOf(sms))))
        val call = Rec(RecKind.CALL, "", "101", "", 5000, 3, 12)
        assertEquals(listOf(call), Records.fromXml(Records.toXml(listOf(call))))
        assertEquals("Жўра", Records.fromVCard("BEGIN:VCARD\r\nVERSION:2.1\r\nN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;=D0=96=D1=9E=\r\n=D1=80=D0=B0;;;\r\nTEL;CELL:123\r\nEND:VCARD").single().name)
    }

    @Test fun parolliEksport() {
        val data = "maxfiy ma’lumot".toByteArray()
        val box = Vault.seal(data, "kalit123".toCharArray())
        assertFalse(String(box, Charsets.ISO_8859_1).contains("maxfiy"))
        assertEquals("maxfiy ma’lumot", Vault.open(box, "kalit123".toCharArray()).decodeToString())
        assertThrows(Exception::class.java) { Vault.open(box, "xato".toCharArray()) }
        assertThrows(Exception::class.java) { Vault.open(box.also { it[box.size - 1] = (it[box.size - 1] + 1).toByte() }, "kalit123".toCharArray()) }
    }

    @Test fun aqlliQidiruv() {
        val today = LocalDate.of(2026, 12, 23)
        fun q(s: String) = SmartQuery.parse(s, today, ZoneOffset.UTC)
        fun day(ms: Long?) = Instant.ofEpochMilli(ms!!).atOffset(ZoneOffset.UTC).toLocalDate().toString()
        q("O‘tgan yil telegram videolar").let { assertEquals(setOf(Kind.VIDEO), it.kinds); assertEquals("Telegram", it.app); assertEquals("2025-01-01", day(it.from)); assertEquals("2026-01-01", day(it.to)); assertEquals("", it.text) }
        q("2023-yil may rasmlari katta").let { assertEquals("2023-05-01", day(it.from)); assertEquals("2023-06-01", day(it.to)); assertEquals(10L shl 20, it.minSize) }
        q("kecha").let { assertEquals("2026-12-22", day(it.from)); assertEquals("2026-12-23", day(it.to)) }
        q("mushuk rasmlarim").let { assertEquals("Hayvonlar", it.label); assertEquals(setOf(Kind.IMAGE), it.kinds) }
        assertEquals("IMG_2041", q("IMG_2041").text.uppercase())
        assertTrue(q("buzilgan videolar").damaged)
    }
}
