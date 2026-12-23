package uz.qmgempire.esimda.core

import com.google.gson.stream.JsonReader
import com.google.gson.stream.JsonWriter
import java.io.InputStream
import java.io.OutputStream
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.PBEKeySpec
import javax.crypto.spec.SecretKeySpec

enum class RecKind(val title: String) { SMS("SMS"), CONTACT("Kontaktlar"), CALL("Qo‘ng‘iroqlar tarixi") }

/**
 * SMS, kontakt yoki qo'ng'iroq. [type]: SMS — 1 kelgan, 2 yuborilgan; qo'ng'iroq — CallLog turi.
 * Kontaktda [number] bir nechta raqamni yangi qator bilan saqlaydi, [text] esa email manzillarini.
 */
data class Rec(val kind: RecKind, val name: String = "", val number: String = "", val text: String = "", val date: Long = 0, val type: Int = 0, val duration: Long = 0) {
    val key: String get() = when (kind) {
        RecKind.SMS -> "s|${digits(number)}|${date / 1000}|${text.hashCode()}"
        RecKind.CALL -> "c|${digits(number)}|${date / 1000}|$duration"
        RecKind.CONTACT -> "k|${name.trim().lowercase()}|${number.lines().map(::digits).filter(String::isNotEmpty).sorted().joinToString(",")}"
    }

    companion object {
        /** Oxirgi 9 raqam: +998901234567 va 90 123 45 67 bir xil deb qaraladi. */
        fun digits(n: String) = n.filter(Char::isDigit).takeLast(9).ifEmpty { n.trim().lowercase() }
    }
}

object Records {
    /** Arxivda bor, lekin telefonda hozir yo'q yozuvlar — ya'ni keyinchalik o'chirilganlar. */
    fun missing(archive: List<Rec>, current: List<Rec>): List<Rec> {
        val now = current.mapTo(HashSet()) { it.key }
        return archive.filter { it.key !in now }.distinctBy { it.key }
    }

    fun merge(archive: List<Rec>, current: List<Rec>) = (archive + current).distinctBy { it.key }

    fun write(list: List<Rec>, out: OutputStream) {
        val w = JsonWriter(out.writer())
        w.beginArray()
        list.forEach { r ->
            w.beginObject().name("k").value(r.kind.name).name("n").value(r.name).name("p").value(r.number).name("t").value(r.text)
                .name("d").value(r.date).name("y").value(r.type.toLong()).name("u").value(r.duration).endObject()
        }
        w.endArray()
        w.flush()
    }

    fun read(input: InputStream): List<Rec> {
        val r = JsonReader(input.reader())
        val out = ArrayList<Rec>()
        r.beginArray()
        while (r.hasNext()) {
            var x = Rec(RecKind.SMS)
            r.beginObject()
            while (r.hasNext()) x = when (r.nextName()) {
                "k" -> x.copy(kind = RecKind.valueOf(r.nextString()))
                "n" -> x.copy(name = r.nextString())
                "p" -> x.copy(number = r.nextString())
                "t" -> x.copy(text = r.nextString())
                "d" -> x.copy(date = r.nextLong())
                "y" -> x.copy(type = r.nextInt())
                "u" -> x.copy(duration = r.nextLong())
                else -> { r.skipValue(); x }
            }
            r.endObject()
            out += x
        }
        r.endArray()
        return out
    }

    // ---- vCard ----
    fun toVCard(list: List<Rec>) = buildString {
        fun esc(s: String) = s.replace("\\", "\\\\").replace("\n", "\\n").replace(",", "\\,").replace(";", "\\;")
        list.filter { it.kind == RecKind.CONTACT }.forEach { c ->
            append("BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${esc(c.name)}\r\nN:;${esc(c.name)};;;\r\n")
            c.number.lines().filter(String::isNotBlank).forEach { append("TEL;TYPE=CELL:$it\r\n") }
            c.text.lines().filter(String::isNotBlank).forEach { append("EMAIL:${esc(it)}\r\n") }
            append("END:VCARD\r\n")
        }
    }

    fun fromVCard(raw: String): List<Rec> {
        val out = ArrayList<Rec>()
        val lines = raw.replace("=\r\n", "=\n").replace(Regex("(?<!=)\r?\n[ \t]"), "").split(Regex("\r?\n"))
        var name = ""; var alt = ""; val tel = ArrayList<String>(); val mail = ArrayList<String>()
        var i = 0
        while (i < lines.size) {
            var line = lines[i++]
            if ("QUOTED-PRINTABLE" in line.uppercase()) while (line.endsWith("=") && i < lines.size) line = line.dropLast(1) + lines[i++]
            val head = line.substringBefore(':').uppercase()
            var value = line.substringAfter(':', "")
            if ("QUOTED-PRINTABLE" in head) value = quoted(value)
            value = value.replace("\\n", "\n").replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\").trim()
            when (head.substringBefore(';').substringAfterLast('.')) {
                "BEGIN" -> { name = ""; alt = ""; tel.clear(); mail.clear() }
                "FN" -> name = value
                "N" -> alt = value.split(';').let { p -> listOf(p.getOrElse(1) { "" }, p.getOrElse(0) { "" }) }.filter(String::isNotBlank).joinToString(" ")
                "TEL" -> tel += value.removePrefix("tel:")
                "EMAIL" -> mail += value
                "END" -> if (name.isNotBlank() || alt.isNotBlank() || tel.isNotEmpty()) out += Rec(RecKind.CONTACT, name.ifBlank { alt.ifBlank { tel.first() } }, tel.distinct().joinToString("\n"), mail.distinct().joinToString("\n"))
            }
        }
        return out
    }

    private fun quoted(s: String): String {
        val b = java.io.ByteArrayOutputStream()
        var i = 0
        while (i < s.length) {
            val hex = if (s[i] == '=' && i + 2 < s.length) s.substring(i + 1, i + 3).toIntOrNull(16) else if (s[i] == '=' && i + 3 == s.length) s.substring(i + 1).toIntOrNull(16) else null
            if (hex != null) { b.write(hex); i += 3 } else { b.write(s[i].toString().toByteArray()); i++ }
        }
        return b.toByteArray().decodeToString()
    }

    // ---- "SMS Backup & Restore" bilan mos XML ----
    private fun attr(s: String) = buildString {
        s.forEach { c -> when (c) { '&' -> append("&amp;"); '<' -> append("&lt;"); '>' -> append("&gt;"); '"' -> append("&quot;"); '\n' -> append("&#10;"); '\r' -> append("&#13;"); else -> if (c.code >= 32 || c == '\t') append(c) } }
    }

    fun toXml(list: List<Rec>): String {
        val sms = list.filter { it.kind == RecKind.SMS }
        val calls = list.filter { it.kind == RecKind.CALL }
        return buildString {
            append("<?xml version='1.0' encoding='UTF-8' standalone='yes' ?>\n")
            if (sms.isNotEmpty() || calls.isEmpty()) {
                append("<smses count=\"${sms.size}\">\n")
                sms.forEach { append("  <sms protocol=\"0\" address=\"${attr(it.number)}\" date=\"${it.date}\" type=\"${it.type}\" subject=\"null\" body=\"${attr(it.text)}\" toa=\"null\" sc_toa=\"null\" service_center=\"null\" read=\"1\" status=\"-1\" locked=\"0\" contact_name=\"${attr(it.name)}\" />\n") }
                append("</smses>\n")
            } else {
                append("<calls count=\"${calls.size}\">\n")
                calls.forEach { append("  <call number=\"${attr(it.number)}\" duration=\"${it.duration}\" date=\"${it.date}\" type=\"${it.type}\" contact_name=\"${attr(it.name)}\" />\n") }
                append("</calls>\n")
            }
        }
    }

    fun fromXml(raw: String): List<Rec> = Regex("<(sms|call)\\s([^>]*)>").findAll(raw).map { m ->
        val a = Regex("(\\w+)\\s*=\\s*(\"[^\"]*\"|'[^']*')").findAll(m.groupValues[2]).associate { it.groupValues[1] to unattr(it.groupValues[2].drop(1).dropLast(1)) }
        fun s(k: String) = a[k].orEmpty().takeIf { it != "null" && it != "(Unknown)" }.orEmpty()
        val sms = m.groupValues[1] == "sms"
        Rec(if (sms) RecKind.SMS else RecKind.CALL, s("contact_name"), s(if (sms) "address" else "number"), s("body"), s("date").toLongOrNull() ?: 0, s("type").toIntOrNull() ?: 1, s("duration").toLongOrNull() ?: 0)
    }.toList()

    private fun unattr(s: String): String {
        val x = Regex("&#(x?)([0-9a-fA-F]+);").replace(s) { String(Character.toChars(it.groupValues[2].toInt(if (it.groupValues[1].isEmpty()) 10 else 16))) }
        return x.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", "\"").replace("&apos;", "'").replace("&amp;", "&")
    }
}

/** Parol bilan himoyalangan eksport: PBKDF2-SHA256 (210 000 takror) + AES-256-GCM. Parol hech qayerda saqlanmaydi. */
object Vault {
    private val MAGIC = "ESIMDA01".toByteArray()

    private fun key(password: CharArray, salt: ByteArray) =
        SecretKeySpec(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(PBEKeySpec(password, salt, 210_000, 256)).encoded, "AES")

    fun seal(plain: ByteArray, password: CharArray): ByteArray {
        val salt = ByteArray(16).also(SecureRandom()::nextBytes)
        val iv = ByteArray(12).also(SecureRandom()::nextBytes)
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key(password, salt), GCMParameterSpec(128, iv)); updateAAD(MAGIC) }
        return MAGIC + salt + iv + c.doFinal(plain)
    }

    fun isSealed(data: ByteArray) = data.size > 52 && data.copyOf(8).contentEquals(MAGIC)

    /** Parol xato yoki fayl buzilgan bo'lsa istisno tashlaydi. */
    fun open(data: ByteArray, password: CharArray): ByteArray {
        require(isSealed(data)) { "Bu ESIMDA himoyalangan fayli emas" }
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, key(password, data.copyOfRange(8, 24)), GCMParameterSpec(128, data, 24, 12)); updateAAD(MAGIC) }
        return c.doFinal(data, 36, data.size - 36)
    }
}
