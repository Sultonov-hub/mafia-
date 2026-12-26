package uz.qmgempire.esimda

import java.util.Random
import java.util.zip.GZIPInputStream
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import uz.qmgempire.esimda.core.*

class RecoveryTest {
    private fun res(name: String) = javaClass.getResourceAsStream("/$name")!!.use { it.readBytes() }
    private val all = mapOf(
        "foto1.jpg" to FileType.JPEG, "rasm.png" to FileType.PNG, "rasm.webp" to FileType.WEBP, "anim.gif" to FileType.GIF, "video.mp4" to FileType.MP4,
        "video.mkv" to FileType.MKV, "video.mov" to FileType.MOV, "video.avi" to FileType.AVI, "ovoz.mp3" to FileType.MP3, "ovoz.ogg" to FileType.OGG,
        "ovoz.m4a" to FileType.M4A, "ovoz.aac" to FileType.AAC, "ovoz.wav" to FileType.WAV, "hujjat.pdf" to FileType.PDF, "hujjat.docx" to FileType.DOCX, "jadval.xlsx" to FileType.XLSX,
    )

    @Test fun `barcha formatlar taniladi va butun deb topiladi`() = all.forEach { (n, t) ->
        val b = res(n)
        val (type, e) = Formats.check(BytesSource(b))
        assertEquals(n, t, type)
        assertTrue("$n: $e", e.complete)
        assertEquals(n, b.size.toLong(), e.length)
    }

    @Test fun `kesilgan fayl butun deb ko'rsatilmaydi`() = listOf("foto1.jpg", "rasm.png", "anim.gif", "video.mp4", "video.avi", "hujjat.pdf", "hujjat.docx", "ovoz.wav", "rasm.webp", "video.mkv").forEach { n ->
        val b = res(n)
        val (_, e) = Formats.check(BytesSource(b.copyOf(b.size * 6 / 10)))
        assertFalse("$n: $e", e.complete)
    }

    @Test fun `FAT kartadan o'chirilgan fayllar baytma-bayt tiklanadi`() {
        // Haqiqiy FAT tizimi: fayllar yozilgan, keyin mdel bilan o'chirilgan
        val card = GZIPInputStream(res("card.img.gz").inputStream()).readBytes()
        val found = ArrayList<Carved>()
        Carver(step = 512).scan(BytesSource(card)) { found += it }
        listOf("foto1.jpg", "foto2.jpg", "video.mp4", "ovoz.mp3", "hujjat.pdf", "hujjat.docx", "rasm.png").forEach { n ->
            val want = res(n)
            val hit = found.firstOrNull { it.complete && it.length >= want.size && it.length <= want.size + 2 && card.copyOfRange(it.offset.toInt(), it.offset.toInt() + want.size).contentEquals(want) }
            assertTrue("$n topilmadi: $found", hit != null)
        }
        assertTrue("ortiqcha natija: $found", found.count { it.complete } == 7)
    }

    @Test fun `kesh konteyneridan rasmlar ajratiladi`() {
        val noise = ByteArray(5001).also(Random(5)::nextBytes)
        val box = noise + res("foto1.jpg") + noise + res("foto2.jpg") + res("foto3.jpg") + noise
        val found = ArrayList<Carved>()
        Carver().scan(BytesSource(box)) { found += it }
        assertEquals(found.toString(), 3, found.count { it.type == FileType.JPEG && it.complete })
        val f = found.first()
        assertArrayEquals(res("foto1.jpg"), RegionStream(BytesSource(box), f.offset, f.length).readBytes())
    }

    @Test fun `tasodifiy baytlardan soxta fayl chiqmaydi`() {
        val found = ArrayList<Carved>()
        Carver().scan(BytesSource(ByteArray(8 shl 20).also(Random(9)::nextBytes))) { found += it }
        assertTrue(found.toString(), found.none { it.complete })
    }

    @Test fun `holatlar halol belgilanadi`() {
        val ok = Extent(100_000, true); val bad = Extent(50_000, false, "Rasm uzilib qolgan")
        assertEquals(Status.CACHE, Assess.judge(Origin.THUMBNAIL, FileType.JPEG, ok).status)
        assertEquals(Status.CACHE, Assess.judge(Origin.CACHE, FileType.JPEG, ok).status)
        assertEquals(Status.ORIGINAL, Assess.judge(Origin.TRASH, FileType.JPEG, ok).status)
        assertEquals(Status.BACKUP, Assess.judge(Origin.BACKUP, FileType.PDF, ok).status)
        assertEquals(Status.PARTIAL, Assess.judge(Origin.DISK, FileType.JPEG, ok).status)
        assertEquals(Status.PARTIAL, Assess.judge(Origin.HIDDEN, FileType.JPEG, bad).status)
        assertEquals(Status.UNKNOWN, Assess.judge(Origin.HIDDEN, null, null).status)
    }

    @Test fun `joylar aniqlanadi`() {
        assertEquals(Origin.TRASH, Places.classify("/storage/emulated/0/DCIM/.trashed-1700000000-IMG_1.jpg"))
        assertEquals(Origin.RECYCLE, Places.classify("/storage/emulated/0/Android/.Trash/com.sec.android.gallery3d/12.jpg"))
        assertEquals(Origin.RECYCLE, Places.classify("/storage/emulated/0/MIUI/Gallery/cloud/.trashBin/a.jpg"))
        assertEquals(Origin.THUMBNAIL, Places.classify("/storage/emulated/0/Pictures/.thumbnails/12.jpg"))
        assertEquals(Origin.CACHE, Places.classify("/storage/emulated/0/Foo/cache/1.0"))
        assertEquals(Origin.HIDDEN, Places.classify("/storage/emulated/0/.maxfiy/1.jpg"))
        assertNull(Places.classify("/storage/emulated/0/DCIM/Camera/1.jpg"))
        assertEquals("IMG_1.jpg", Places.cleanName(".trashed-1700000000-IMG_1.jpg"))
        assertTrue(Places.isContainer("/x/imgcache.0") && Places.isContainer("/x/.thumbdata4--1967290299"))
        assertFalse(Places.isContainer("/x/foto.jpg"))
    }

    @Test fun `o'xshash rasmlar guruhlanadi`() {
        val a = IntArray(72) { (it * 37) % 255 }
        val h = Similarity.dHash(a); val h2 = Similarity.dHash(IntArray(72) { a[it] / 2 + 20 })
        assertTrue(Similarity.distance(h, h2) <= 5)
        assertEquals(listOf(listOf("a", "b")), Similarity.groups(listOf("a" to h, "b" to h2, "c" to h.inv(), "d" to 0L, "e" to 0L)))
    }

    @Test fun `kamera fayli va haqiqiy sana aniqlanadi`() {
        val utc = java.time.ZoneOffset.UTC
        fun day(p: String) = Places.dateInName(p, utc)?.let { java.time.Instant.ofEpochMilli(it).toString() }
        assertEquals("2024-05-12T10:15:00Z", day("/x/IMG_20240512_101500.jpg"))
        assertEquals("2024-05-12T10:15:00Z", day("/x/.trashed-1700000000-VID_20240512_101500.mp4"))
        assertEquals("2023-05-13T12:00:00Z", day("/x/IMG-20230513-WA0001.jpg"))
        assertEquals("2024-01-02T03:04:05Z", day("/x/photo_2024-01-02_03-04-05.jpg"))
        assertNull(day("/x/1700000001.jpg")); assertNull(day("/x/99999999.jpg"))
        assertEquals("Kamera", Places.app("/storage/emulated/0/MIUI/Gallery/cloud/.trashBin/IMG_20240512_101500.jpg"))
        assertEquals("Kamera", Places.app("/storage/emulated/0/DCIM/Camera/a.jpg"))
        assertEquals("Telegram", Places.app("/storage/emulated/0/Pictures/Telegram/IMG_20240512_101500.jpg"))
        assertEquals("2024-11-05T10:20:30Z", java.time.Instant.ofEpochMilli(Formats.movieDate(Cursor(BytesSource(res("eski.mp4"))), 0)!!).toString())
        assertNull(Formats.movieDate(Cursor(BytesSource(res("video.mp4"))), 0))
    }
}
