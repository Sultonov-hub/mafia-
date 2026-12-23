package uz.qmg.mediadownloader.security

import java.io.File
import java.security.MessageDigest
import uz.qmg.mediadownloader.data.MediaKind

/** Faylni kengaytmasiga emas, haqiqiy imzosiga (magic bytes) qarab taniydi. */
object FileInspector {
    data class Detected(val mime: String, val extension: String, val kind: MediaKind)

    fun detect(head: ByteArray): Detected? {
        fun ascii(from: Int, to: Int) = if (head.size >= to) String(head, from, to - from, Charsets.ISO_8859_1) else ""
        fun starts(vararg bytes: Int) = head.size >= bytes.size && bytes.indices.all { head[it].toInt() and 0xFF == bytes[it] }
        fun image(type: String, ext: String = type) = Detected("image/$type", ext, MediaKind.IMAGE)
        fun video(type: String, ext: String = type) = Detected("video/$type", ext, MediaKind.VIDEO)
        return when {
            starts(0xFF, 0xD8, 0xFF) -> image("jpeg", "jpg")
            starts(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A) -> image("png")
            ascii(0, 6) == "GIF87a" || ascii(0, 6) == "GIF89a" -> image("gif")
            ascii(0, 4) == "RIFF" && ascii(8, 12) == "WEBP" -> image("webp")
            ascii(0, 4) == "RIFF" && ascii(8, 12) == "AVI " -> video("x-msvideo", "avi")
            starts(0x1A, 0x45, 0xDF, 0xA3) ->
                if (String(head, Charsets.ISO_8859_1).contains("webm")) video("webm") else video("x-matroska", "mkv")
            ascii(0, 4) == "OggS" -> video("ogg", "ogv")
            ascii(4, 8) == "ftyp" -> when (ascii(8, 12)) {
                "avif", "avis" -> image("avif")
                "heic", "heix", "mif1", "msf1" -> image("heic")
                "qt  " -> video("quicktime", "mov")
                "M4A ", "M4B " -> null
                else -> if (ascii(8, 11) == "3gp") video("3gpp", "3gp") else video("mp4")
            }
            else -> null
        }
    }

    fun detect(file: File): Detected? = file.inputStream().use { input ->
        val head = ByteArray(64)
        var read = 0
        while (read < head.size) {
            val n = input.read(head, read, head.size - read)
            if (n < 0) break
            read += n
        }
        detect(head.copyOf(read))
    }

    fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        file.inputStream().use { input ->
            val buffer = ByteArray(1 shl 16)
            while (true) {
                val n = input.read(buffer)
                if (n < 0) break
                digest.update(buffer, 0, n)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }

    fun safeName(title: String, id: Long, extension: String): String {
        val base = title.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), " ").replace(Regex("\\s+"), " ").trim(' ', '.')
            .removeSuffix(".$extension").take(70).trim().ifEmpty { "QMG media" }
        return "$base-$id.$extension"
    }
}
