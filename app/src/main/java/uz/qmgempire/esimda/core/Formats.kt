package uz.qmgempire.esimda.core

import java.util.zip.CRC32

enum class Kind { IMAGE, VIDEO, AUDIO, DOCUMENT, OTHER }

enum class FileType(val ext: String, val mime: String, val kind: Kind, vararg val aliases: String) {
    JPEG("jpg", "image/jpeg", Kind.IMAGE, "jpeg", "jpe"),
    PNG("png", "image/png", Kind.IMAGE),
    WEBP("webp", "image/webp", Kind.IMAGE),
    GIF("gif", "image/gif", Kind.IMAGE),
    HEIC("heic", "image/heic", Kind.IMAGE, "heif"),
    MP4("mp4", "video/mp4", Kind.VIDEO, "m4v"),
    MOV("mov", "video/quicktime", Kind.VIDEO),
    GP3("3gp", "video/3gpp", Kind.VIDEO, "3gpp", "3g2"),
    MKV("mkv", "video/x-matroska", Kind.VIDEO, "webm"),
    AVI("avi", "video/x-msvideo", Kind.VIDEO),
    MP3("mp3", "audio/mpeg", Kind.AUDIO),
    WAV("wav", "audio/x-wav", Kind.AUDIO),
    AAC("aac", "audio/aac", Kind.AUDIO),
    M4A("m4a", "audio/mp4", Kind.AUDIO),
    OGG("ogg", "audio/ogg", Kind.AUDIO, "oga", "opus"),
    PDF("pdf", "application/pdf", Kind.DOCUMENT),
    DOCX("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", Kind.DOCUMENT),
    XLSX("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", Kind.DOCUMENT),
    TXT("txt", "text/plain", Kind.DOCUMENT),
    ZIP("zip", "application/zip", Kind.OTHER);

    companion object {
        private val byExt = entries.flatMap { t -> (listOf(t.ext) + t.aliases).map { it to t } }.toMap()
        fun ofName(name: String): FileType? = byExt[name.substringAfterLast('.', "").lowercase()]
    }
}

/** Fayl qayerda tugashi va tuzilishi to'liqmi. [length] har doim boshidan hisoblanadi. */
data class Extent(val length: Long, val complete: Boolean, val note: String = "")

/** Formatlarni imzo (signature) bo'yicha tanish va tuzilishini tekshirish. */
object Formats {
    private val MOV_BRANDS = setOf("qt  ")
    private val HEIC_BRANDS = setOf("heic", "heix", "hevc", "heim", "heis", "mif1", "msf1")
    private val M4A_BRANDS = setOf("M4A ", "M4B ")
    private val TOP_BOXES = setOf("ftyp", "moov", "mdat", "free", "skip", "wide", "meta", "uuid", "udta", "moof", "mfra", "sidx", "styp", "pnot", "junk", "idat", "sefd", "mpvd", "beam", "prfl", "pdin", "emsg", "ssix")

    fun sniff(c: Cursor, p: Long = 0): FileType? = when (c.u8(p)) {
        0xFF -> when {
            c.u8(p + 1) == 0xD8 && c.u8(p + 2) == 0xFF && c.u8(p + 3).let { it in 0xC0..0xFE && it != 0xD8 && it != 0xD9 } -> FileType.JPEG
            c.u8(p + 1).let { it == 0xF1 || it == 0xF9 } && adtsFrame(c, p) > 0 && adtsFrame(c, p + adtsFrame(c, p)) > 0 -> FileType.AAC
            mp3Frame(c, p) > 0 && mp3Frame(c, p + mp3Frame(c, p)) > 0 -> FileType.MP3
            else -> null
        }
        0x89 -> if (c.be32(p) == 0x89504E47L && c.be32(p + 4) == 0x0D0A1A0AL) FileType.PNG else null
        'G'.code -> if (c.matches(p, "GIF87a") || c.matches(p, "GIF89a")) FileType.GIF else null
        'R'.code -> if (!c.matches(p, "RIFF")) null else when (c.ascii(p + 8, 4)) {
            "WEBP" -> FileType.WEBP
            "WAVE" -> FileType.WAV
            "AVI " -> FileType.AVI
            else -> null
        }
        'I'.code -> if (c.matches(p, "ID3") && c.u8(p + 3) in 2..4 && c.u8(p + 4) < 0x10 && (6..9).all { c.u8(p + it) in 0..0x7F }) FileType.MP3 else null
        'O'.code -> if (c.matches(p, "OggS") && c.u8(p + 4) == 0) FileType.OGG else null
        '%'.code -> if (c.matches(p, "%PDF-")) FileType.PDF else null
        'P'.code -> if (c.be32(p) == 0x504B0304L && c.le16(p + 26) in 1..512) zipType(c, p) else null
        0x1A -> if (c.be32(p) == 0x1A45DFA3L) FileType.MKV else null
        0 -> if (c.matches(p + 4, "ftyp") && c.be32(p) in 8L..512L) isoType(c, p) else null
        else -> null
    }

    private fun isoType(c: Cursor, p: Long): FileType {
        val brand = c.ascii(p + 8, 4)
        return when {
            brand in MOV_BRANDS -> FileType.MOV
            brand in HEIC_BRANDS -> FileType.HEIC
            brand in M4A_BRANDS -> FileType.M4A
            brand.startsWith("3g") -> FileType.GP3
            else -> FileType.MP4
        }
    }

    private fun zipType(c: Cursor, p: Long): FileType {
        var q = p
        repeat(12) {
            if (c.be32(q) != 0x504B0304L) return FileType.ZIP
            val n = c.le16(q + 26)
            val name = c.ascii(q + 30, minOf(n, 64))
            if (name.startsWith("word/")) return FileType.DOCX
            if (name.startsWith("xl/")) return FileType.XLSX
            var next = q + 30 + n + c.le16(q + 28)
            val sized = c.le32(q + 18)
            if (c.le16(q + 6) and 8 != 0 && sized == 0L) {
                // O'lcham keyin yozilgan: keyingi sarlavhani yaqin atrofdan qidiramiz
                val limit = minOf(c.size, next + (1 shl 20))
                while (next < limit && !(c.u8(next) == 0x50 && (c.be32(next) == 0x504B0304L || c.be32(next) == 0x504B0102L))) next++
                if (next >= limit) return FileType.ZIP
            } else next += sized
            q = next
        }
        return FileType.ZIP
    }

    /** Faylning [p] dan boshlangan qismini tuzilishi bo'yicha oxirigacha kuzatadi. */
    fun extent(c: Cursor, p: Long, type: FileType): Extent = when (type) {
        FileType.JPEG -> jpeg(c, p)
        FileType.PNG -> png(c, p)
        FileType.GIF -> gif(c, p)
        FileType.WEBP, FileType.WAV, FileType.AVI -> riff(c, p)
        FileType.MP4, FileType.MOV, FileType.GP3, FileType.M4A, FileType.HEIC -> iso(c, p, type)
        FileType.MP3 -> frames(c, p, ::mp3Frame)
        FileType.AAC -> frames(c, p, ::adtsFrame)
        FileType.OGG -> ogg(c, p)
        FileType.PDF -> pdf(c, p)
        FileType.DOCX, FileType.XLSX, FileType.ZIP -> zip(c, p)
        FileType.MKV -> mkv(c, p)
        FileType.TXT -> Extent(c.size - p, true)
    }

    private fun cut(end: Long, p: Long, note: String) = Extent((end - p).coerceAtLeast(0), false, note)

    private fun jpeg(c: Cursor, p: Long): Extent {
        var q = p + 2
        var frame = false
        var scan = false
        while (true) {
            if (c.u8(q) != 0xFF) return cut(q, p, if (scan) "Rasm oxiri yo‘q" else "Sarlavha buzilgan")
            while (c.u8(q + 1) == 0xFF) q++
            val m = c.u8(q + 1)
            when {
                m == 0xD9 -> return if (scan && frame) Extent(q + 2 - p, true) else cut(q + 2, p, "Rasm ma’lumoti yo‘q")
                m == 0x01 || m in 0xD0..0xD7 -> q += 2
                m in 0xC0..0xFE && m != 0xD8 -> {
                    val len = c.be16(q + 2)
                    if (len < 2 || q + 2 + len > c.size) return cut(minOf(q, c.size), p, "Rasm uzilib qolgan")
                    if (m in 0xC0..0xCF && m != 0xC4 && m != 0xC8 && m != 0xCC) {
                        if (c.be16(q + 7) == 0 || c.be16(q + 5) < 0) return cut(q, p, "Rasm o‘lchami noto‘g‘ri")
                        frame = true
                    }
                    q += 2 + len
                    if (m == 0xDA) {
                        if (!frame) return cut(q, p, "Sarlavha buzilgan")
                        scan = true
                        // Siqilgan ma'lumot: FF00 va RSTn dan boshqa belgigacha
                        while (true) {
                            val b = c.u8(q)
                            if (b < 0) return cut(q, p, "Rasm uzilib qolgan")
                            if (b == 0xFF) {
                                val n = c.u8(q + 1)
                                if (n < 0) return cut(q, p, "Rasm uzilib qolgan")
                                if (n != 0 && n !in 0xD0..0xD7 && n != 0xFF) break
                                q += if (n == 0xFF) 1 else 2
                            } else q++
                        }
                    }
                }
                else -> return cut(q, p, "Tuzilishi buzilgan")
            }
        }
    }

    private fun png(c: Cursor, p: Long): Extent {
        var q = p + 8
        var data = false
        while (true) {
            val len = c.be32(q)
            val name = c.ascii(q + 4, 4)
            if (len < 0 || len > Int.MAX_VALUE || name.length < 4 || !name.all { it in 'a'..'z' || it in 'A'..'Z' }) return cut(q, p, "PNG uzilib qolgan")
            if (q + 12 + len > c.size) return cut(c.size, p, "PNG uzilib qolgan")
            val crc = CRC32()
            for (i in 0 until 4 + len) crc.update(c.u8(q + 4 + i))
            if (crc.value != c.be32(q + 8 + len)) return cut(q, p, "PNG nazorat summasi mos emas")
            q += 12 + len
            if (name == "IDAT") data = true
            if (name == "IEND") return Extent(q - p, data)
        }
    }

    private fun gif(c: Cursor, p: Long): Extent {
        fun table(flags: Int) = if (flags and 0x80 != 0) 3L shl ((flags and 7) + 1) else 0L
        var q = p + 13 + table(c.u8(p + 10).coerceAtLeast(0))
        fun blocks(): Boolean {
            while (true) {
                val n = c.u8(q)
                if (n < 0) return false
                q += 1 + n
                if (n == 0) return true
            }
        }
        var frames = 0
        while (true) when (c.u8(q)) {
            0x3B -> return Extent(q + 1 - p, frames > 0)
            0x21 -> { q += 2; if (!blocks()) return cut(c.size, p, "GIF uzilib qolgan") }
            0x2C -> {
                q += 10 + table(c.u8(q + 9).coerceAtLeast(0)) + 1
                if (!blocks()) return cut(c.size, p, "GIF uzilib qolgan")
                frames++
            }
            else -> return cut(minOf(q, c.size), p, "GIF tuzilishi buzilgan")
        }
    }

    private fun riff(c: Cursor, p: Long): Extent {
        var end = p + 8 + c.le32(p + 4)
        while (c.matches(end, "RIFF") && c.matches(end + 8, "AVIX")) end += 8 + c.le32(end + 4)
        if (end - p < 20) return cut(p, p, "Hajm noto‘g‘ri")
        // Bo'laklar nomi harflardan iborat bo'lishi shart
        if (!c.ascii(p + 12, 4).all { it.code in 32..126 }) return cut(p, p, "Tuzilishi buzilgan")
        return if (end > c.size) cut(c.size, p, "Fayl uzilib qolgan") else Extent(end - p, true)
    }

    private fun iso(c: Cursor, p: Long, type: FileType): Extent {
        var q = p
        val seen = HashSet<String>()
        var open = false
        while (q < c.size) {
            var len = c.be32(q)
            val name = c.ascii(q + 4, 4)
            if (name !in TOP_BOXES || (name == "ftyp" && q != p)) break
            if (len == 1L) len = c.be64(q + 8)
            if (len == 0L) { len = c.size - q; open = true }
            if (len < 8) break
            if (q + len > c.size) return cut(c.size, p, if ("moov" in seen || type == FileType.HEIC) "Fayl uzilib qolgan" else "Video indeksi (moov) topilmadi")
            seen += name
            q += len
            if (open) break
        }
        val whole = if (type == FileType.HEIC) "meta" in seen && ("mdat" in seen || "idat" in seen)
        else "moov" in seen && ("mdat" in seen || "moof" in seen)
        return Extent(q - p, whole, if (whole) "" else if ("moov" in seen) "Media ma’lumoti yo‘q" else "Video indeksi (moov) topilmadi")
    }

    private val MP3_V1 = intArrayOf(0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320)
    private val MP3_V2 = intArrayOf(0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160)

    private fun mp3Frame(c: Cursor, p: Long): Int {
        val a = c.u8(p + 1)
        val b = c.u8(p + 2)
        if (c.u8(p) != 0xFF || a < 0 || b < 0 || a and 0xE0 != 0xE0 || (a shr 1) and 3 != 1) return 0
        val version = (a shr 3) and 3
        val rate = (b shr 2) and 3
        val br = b shr 4
        if (version == 1 || rate == 3 || br == 0 || br == 15) return 0
        val hz = intArrayOf(44100, 48000, 32000)[rate] shr when (version) { 3 -> 0; 2 -> 1; else -> 2 }
        val kbps = if (version == 3) MP3_V1[br] else MP3_V2[br]
        return (if (version == 3) 144 else 72) * kbps * 1000 / hz + ((b shr 1) and 1)
    }

    private fun adtsFrame(c: Cursor, p: Long): Int {
        if (c.u8(p) != 0xFF || c.u8(p + 1).let { it < 0 || it and 0xF6 != 0xF0 } || c.u8(p + 5) < 0 || (c.u8(p + 2) shr 2) and 15 > 12) return 0
        val n = ((c.u8(p + 3) and 3) shl 11) or (c.u8(p + 4) shl 3) or (c.u8(p + 5) shr 5)
        return if (n < 8) 0 else n
    }

    private fun frames(c: Cursor, p: Long, frame: (Cursor, Long) -> Int): Extent {
        var q = p
        if (c.matches(p, "ID3")) {
            q += 10 + (6..9).fold(0L) { acc, i -> (acc shl 7) or c.u8(p + i).toLong() }
            var pad = 0
            while (pad++ < 4096 && c.u8(q) == 0) q++
        }
        var count = 0
        while (true) {
            val n = frame(c, q)
            if (n <= 0) break
            if (q + n > c.size) return if (count > 8) Extent(c.size - p, true) else cut(c.size, p, "Audio uzilib qolgan")
            q += n
            count++
        }
        if (c.matches(q, "TAG")) q += 128
        return if (count >= 8) Extent(minOf(q, c.size) - p, true) else cut(q, p, "Audio ma’lumoti yo‘q")
    }

    private fun ogg(c: Cursor, p: Long): Extent {
        var q = p
        var pages = 0
        while (c.matches(q, "OggS")) {
            val segments = c.u8(q + 26)
            if (segments < 0) return cut(c.size, p, "Audio uzilib qolgan")
            val last = c.u8(q + 5) and 4 != 0
            q += 27 + segments + (0 until segments).sumOf { c.u8(q + 27 + it).coerceAtLeast(0).toLong() }
            if (q > c.size) return cut(c.size, p, "Audio uzilib qolgan")
            pages++
            if (last) return Extent(q - p, pages > 2)
        }
        return Extent(q - p, pages > 2, if (pages > 2) "" else "Audio ma’lumoti yo‘q")
    }

    private fun pdf(c: Cursor, p: Long): Extent {
        val gap = 32L shl 20
        var q = p + 5
        var end = -1L
        while (q < c.size && q - maxOf(end, p) < gap) {
            if (c.u8(q) == '%'.code) {
                if (c.matches(q, "%%EOF")) {
                    end = q + 5
                    while (c.u8(end).let { it == 13 || it == 10 }) end++
                } else if (c.matches(q, "%PDF-")) break
            }
            q++
        }
        return if (end > 0) Extent(end - p, true) else cut(q, p, "PDF oxiri topilmadi")
    }

    private fun zip(c: Cursor, p: Long): Extent {
        var q = p
        val limit = minOf(c.size, p + (2L shl 30))
        while (q < limit) {
            if (c.u8(q) == 0x50 && c.be32(q) == 0x504B0506L) {
                val dir = c.le32(q + 12)
                val at = c.le32(q + 16)
                if (dir >= 0 && at >= 0 && (p + at + dir == q || at == 0xFFFFFFFFL)) return Extent(minOf(q + 22 + c.le16(q + 20).coerceAtLeast(0), c.size) - p, true)
            }
            q++
        }
        return cut(q, p, "Arxiv oxiri topilmadi")
    }

    private fun mkv(c: Cursor, p: Long): Extent {
        fun size(q: Long): Pair<Long, Int>? {
            val b = c.u8(q)
            if (b <= 0) return null
            val n = Integer.numberOfLeadingZeros(b) - 24 + 1
            var v = (b and (0xFF shr n)).toLong()
            var ones = v == (0xFF shr n).toLong()
            for (i in 1 until n) { val x = c.u8(q + i); if (x < 0) return null; if (x != 0xFF) ones = false; v = (v shl 8) or x.toLong() }
            return (if (ones) -1L else v) to n
        }
        val head = size(p + 4) ?: return cut(p, p, "Sarlavha buzilgan")
        val seg = p + 4 + head.second + head.first
        if (head.first < 0 || c.be32(seg) != 0x18538067L) return cut(minOf(seg, c.size), p, "Video ma’lumoti yo‘q")
        val body = size(seg + 4) ?: return cut(c.size, p, "Video uzilib qolgan")
        if (body.first < 0) return Extent(minOf(c.size - p, 2L shl 30), true, "Aniq hajmi yozilmagan")
        val end = seg + 4 + body.second + body.first
        return if (end > c.size) cut(c.size, p, "Video uzilib qolgan") else Extent(end - p, true)
    }

    /** MP4/MOV ichidagi suratga olingan vaqt (mvhd). Yozilmagan bo'lsa null. */
    fun movieDate(c: Cursor, p: Long): Long? {
        var q = p
        repeat(64) {
            var len = c.be32(q)
            val name = c.ascii(q + 4, 4)
            if (len == 1L) len = c.be64(q + 8)
            if (name == "moov") {
                if (!c.matches(q + 12, "mvhd")) return null
                val secs = if (c.u8(q + 16) == 1) c.be64(q + 20) else c.be32(q + 20)
                val ms = (secs - 2_082_844_800L) * 1000 // 1904-yildan hisoblanadi
                return ms.takeIf { secs > 0 && it in 946_684_800_000..System.currentTimeMillis() + 86_400_000 }
            }
            if (len < 8 || q + len >= c.size) return null
            q += len
        }
        return null
    }

    /** Alohida fayl to'liqmi. Imzo kengaytmaga mos kelmasa, haqiqiy tur qaytadi. */
    fun check(src: ByteSource, declared: FileType? = null): Pair<FileType?, Extent> {
        val c = Cursor(src)
        val type = sniff(c) ?: return (if (declared == FileType.TXT) FileType.TXT else null) to
            Extent(src.size, declared == FileType.TXT && src.size > 0, if (declared == FileType.TXT) "" else "Fayl boshi tanilmadi")
        return type to extent(c, 0, type)
    }
}
