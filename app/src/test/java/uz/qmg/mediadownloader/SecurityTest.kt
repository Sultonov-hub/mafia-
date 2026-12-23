package uz.qmg.mediadownloader

import java.net.InetAddress
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.security.FileInspector
import uz.qmg.mediadownloader.security.UnsafeUrlException
import uz.qmg.mediadownloader.security.UrlGuard

class SecurityTest {
    private fun blocked(url: String) = assertThrows(url, UnsafeUrlException::class.java) { UrlGuard.parse(url) }

    @Test fun `xavfli manzillar to'siladi`() {
        listOf(
            "https://localhost/a.jpg", "https://127.0.0.1/a.jpg", "https://192.168.1.1/a.jpg", "https://10.0.0.5/x.mp4", "https://[::1]/a.jpg", "https://[fd00::1]/a.jpg",
            "https://router.local/a.jpg", "https://user:pass@example.com/a.jpg", "https://example.com/video.apk", "https://example.com/film.mp4.exe", "salom dunyo",
        ).forEach(::blocked)
        assertTrue(UrlGuard.isPrivate(InetAddress.getByName("169.254.169.254")))
        assertFalse(UrlGuard.isPrivate(InetAddress.getByName("8.8.8.8")))
    }

    @Test fun `havola matndan ajratiladi va https ga o'tkaziladi`() {
        assertEquals("https://t.me/durov/1", UrlGuard.extract("Zo'r post! https://t.me/durov/1."))
        assertEquals("https://example.com/a.jpg", UrlGuard.parse("http://example.com/a.jpg").toString())
        assertEquals("https://vimeo.com/76979871", UrlGuard.parse("vimeo.com/76979871").toString())
        assertNull(UrlGuard.extract("shunchaki matn"))
    }

    @Test fun `fayl turi imzosidan aniqlanadi`() {
        fun kind(vararg b: Int) = FileInspector.detect(ByteArray(64) { b.getOrElse(it) { 0 }.toByte() })
        assertEquals("image/jpeg", kind(0xFF, 0xD8, 0xFF)!!.mime)
        assertEquals("image/png", kind(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)!!.mime)
        assertEquals(MediaKind.VIDEO, FileInspector.detect("\u0000\u0000\u0000\u0020ftypisom\u0000\u0000".toByteArray(Charsets.ISO_8859_1))!!.kind)
        assertEquals("image/avif", FileInspector.detect("\u0000\u0000\u0000\u0020ftypavif\u0000\u0000".toByteArray(Charsets.ISO_8859_1))!!.mime)
        assertEquals("video/webm", FileInspector.detect(byteArrayOf(0x1A, 0x45, 0xDF.toByte(), 0xA3.toByte()) + "....webm".toByteArray())!!.mime)
        assertNull(FileInspector.detect("PK\u0003\u0004 apk".toByteArray()))
        assertNull(FileInspector.detect("<html>".toByteArray()))
        assertNull(FileInspector.detect(ByteArray(0)))
    }

    @Test fun `fayl nomi xavfsiz qilinadi`() {
        assertEquals("etc passwd-3.jpg", FileInspector.safeName("../../etc/passwd", 3, "jpg"))
        assertEquals("QMG media-1.mp4", FileInspector.safeName("///", 1, "mp4"))
        assertTrue(FileInspector.safeName("a".repeat(500), 1, "mp4").length < 90)
    }
}
