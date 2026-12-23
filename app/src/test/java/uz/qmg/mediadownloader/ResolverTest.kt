package uz.qmg.mediadownloader

import kotlinx.coroutines.runBlocking
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okio.Buffer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.net.ArchiveItem
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.net.TweetResponse
import uz.qmg.mediadownloader.net.VimeoVideo
import uz.qmg.mediadownloader.resolve.ArchiveAdapter
import uz.qmg.mediadownloader.resolve.CommonsAdapter
import uz.qmg.mediadownloader.resolve.DirectProbe
import uz.qmg.mediadownloader.resolve.LinkResolver
import uz.qmg.mediadownloader.resolve.OpenGraph
import uz.qmg.mediadownloader.resolve.Platform
import uz.qmg.mediadownloader.resolve.Resolved
import uz.qmg.mediadownloader.resolve.StockAdapter
import uz.qmg.mediadownloader.resolve.VimeoAdapter
import uz.qmg.mediadownloader.resolve.XAdapter
import uz.qmg.mediadownloader.resolve.defaultAdapters
import uz.qmg.mediadownloader.ui.LibraryFilter
import uz.qmg.mediadownloader.ui.SortBy
import uz.qmg.mediadownloader.ui.buildLibrary
import uz.qmg.mediadownloader.ui.bytes
import uz.qmg.mediadownloader.ui.duration

class ResolverTest {
    private val client = Http.base()
    private val dead = "https://localhost/"
    private val resolver = LinkResolver(defaultAdapters(DirectProbe(client), Http.api(client, dead), Http.api(client, dead), Http.api(client, dead), Http.api(client, dead), Http.api(client, dead), FakeSecrets()))

    @Test fun `havola o'z platformasiga boradi`() {
        mapOf(
            "https://www.instagram.com/reel/abc/" to Platform.INSTAGRAM, "https://vm.tiktok.com/x/" to Platform.TIKTOK, "https://youtu.be/abc" to Platform.YOUTUBE,
            "https://rr1.googlevideo.com/videoplayback" to Platform.YOUTUBE, "https://m.facebook.com/watch" to Platform.FACEBOOK, "https://x.com/a/status/1" to Platform.X,
            "https://twitter.com/a/status/1" to Platform.X, "https://pin.it/1" to Platform.PINTEREST, "https://i.redd.it/a.jpg" to Platform.REDDIT, "https://t.me/a/1" to Platform.TELEGRAM,
            "https://player.vimeo.com/video/1" to Platform.VIMEO, "https://commons.wikimedia.org/wiki/File:A.jpg" to Platform.COMMONS, "https://archive.org/details/x" to Platform.ARCHIVE,
            "https://www.pexels.com/photo/a-1/" to Platform.PEXELS, "https://pixabay.com/photos/a-1/" to Platform.PIXABAY, "https://notx.com/a" to Platform.WEB, "https://example.com/a.jpg" to Platform.WEB,
        ).forEach { (url, platform) -> assertEquals(url, platform, resolver.platformOf(url.toHttpUrl())) }
    }

    @Test fun `ruxsatsiz platforma yolg'on natija bermaydi`() = runBlocking {
        listOf("https://www.instagram.com/reel/abc/", "https://www.youtube.com/watch?v=1", "https://www.tiktok.com/@a/video/1", "https://fb.watch/1", "https://x.com/a/status/1", "https://vimeo.com/1", "https://t.me/c/123/4")
            .forEach { assertTrue(it, resolver.resolve(it) is Resolved.Info) }
    }

    @Test fun `sahifa nomlari va raqamlari ajratiladi`() {
        assertEquals("File:Amir Temur.jpg", CommonsAdapter.title("https://commons.wikimedia.org/wiki/File:Amir%20Temur.jpg".toHttpUrl()))
        assertEquals("File:A_b.webm", CommonsAdapter.title("https://uz.wikipedia.org/wiki/X#/media/Fayl:A_b.webm".toHttpUrl()))
        assertEquals(null, CommonsAdapter.title("https://uz.wikipedia.org/wiki/Samarqand".toHttpUrl()))
        assertEquals(2014422L, StockAdapter.pageId("https://www.pexels.com/photo/brown-rocks-2014422/".toHttpUrl()))
    }

    @Test fun `to'g'ridan-to'g'ri fayl va sahifa tekshiriladi`() = runBlocking {
        val server = MockWebServer().apply { start() }
        val probe = DirectProbe(client)
        server.enqueue(MockResponse().setResponseCode(206).setHeader("Content-Range", "bytes 0-63/5000").setBody(Buffer().write(byteArrayOf(-1, -40, -1, 0)).write(ByteArray(60))))
        val file = probe.probe(server.url("/my_photo.jpg")) as DirectProbe.Result.File
        assertEquals(5000L to "image/jpeg", file.size to file.detected.mime)
        repeat(2) { server.enqueue(MockResponse().setHeader("Content-Type", "text/html; charset=utf-8").setBody("<html><meta content='https://a/b.jpg?x=1&amp;y=2' property=\"og:image\"></html>")) }
        val page = probe.probe(server.url("/page")) as DirectProbe.Result.Page
        assertEquals("https://a/b.jpg?x=1&y=2", OpenGraph.parse(page.html)["og:image"])
        server.enqueue(MockResponse().setHeader("Content-Type", "application/vnd.apple.mpegurl").setBody("#EXTM3U"))
        assertTrue(probe.probe(server.url("/s.m3u8")) is DirectProbe.Result.Other)
        server.enqueue(MockResponse().setHeader("Content-Type", "image/jpeg").setBody("MZ soxta"))
        assertTrue(probe.probe(server.url("/fake.jpg")) is DirectProbe.Result.Other)
        server.shutdown()
    }

    @Test fun `Internet Archive, Vimeo va X javoblari`() {
        val a = ArchiveAdapter.map("film", Http.json.decodeFromString<ArchiveItem>("""{"metadata":{"title":["Film"],"creator":"C","licenseurl":"https://creativecommons.org/publicdomain/mark/1.0/"},"files":[{"name":"film 1.mp4","size":"100","width":"640","height":"480","source":"original"},{"name":"film 1.ogv","size":"50","source":"derivative"},{"name":"film.xml","size":"5"},{"name":"yopiq.mp4","size":"9","private":"true"}]}""")) as Resolved.Ready
        assertEquals(listOf("video/mp4", "video/ogg"), a.items.single().variants.map { it.mime })
        assertEquals("https://archive.org/download/film/film%201.mp4", a.items.single().variants.first().url)
        assertEquals("publicdomain/mark/1.0", a.items.single().license)
        assertTrue(ArchiveAdapter.map("x", Http.json.decodeFromString<ArchiveItem>("""{"metadata":{"access-restricted-item":"true"},"files":[{"name":"a.mp4","size":"1"}]}""")) is Resolved.Info)
        assertTrue(VimeoAdapter.map("u", Http.json.decodeFromString<VimeoVideo>("""{"name":"n","link":"l"}""")) is Resolved.Info)
        val v = VimeoAdapter.map("u", Http.json.decodeFromString<VimeoVideo>("""{"name":"n","link":"l","user":{"name":"U"},"download":[{"quality":"hd","type":"video/mp4","width":1920,"height":1080,"link":"https://v","size":5}]}""")) as Resolved.Ready
        assertEquals("1080p", v.items.single().variants.single().label)
        val x = XAdapter.map("u", Http.json.decodeFromString<TweetResponse>("""{"data":{"id":"1","text":"Salom https://t.co/abc"},"includes":{"users":[{"username":"q","id":"2","name":"Q"}],"media":[{"media_key":"7_1","type":"video","preview_image_url":"https://p","duration_ms":9000,"variants":[{"content_type":"application/x-mpegURL","url":"https://h"},{"bit_rate":832000,"content_type":"video/mp4","url":"https://video.twimg.com/v/640x360/a.mp4"},{"bit_rate":2176000,"content_type":"video/mp4","url":"https://video.twimg.com/v/1280x720/a.mp4"}]}]}}""")) as Resolved.Ready
        assertEquals(listOf("720p", "360p"), x.items.single().variants.map { it.label })
        assertEquals("Salom", x.items.single().title)
    }

    @Test fun `kutubxona filtri, saralash va takroriylar`() {
        fun row(id: Long, kind: MediaKind, sha: String, size: Long, folder: String = "", status: Status = Status.COMPLETED) =
            DownloadRow(id, "u$id", "Fayl $id", kind, status = status, sha256 = sha, totalBytes = size, folder = folder, finishedAt = id)
        val rows = listOf(row(1, MediaKind.IMAGE, "x", 5), row(2, MediaKind.VIDEO, "y", 50, "Dars"), row(3, MediaKind.IMAGE, "x", 5), row(4, MediaKind.IMAGE, "z", 1, status = Status.RUNNING))
        fun ids(f: LibraryFilter) = buildLibrary(rows, listOf("Bo'sh"), f).files.map { it.id }
        assertEquals(listOf(3L, 2L, 1L), ids(LibraryFilter()))
        assertEquals(listOf(3L, 1L), ids(LibraryFilter(kind = MediaKind.IMAGE)))
        assertEquals(listOf(1L, 3L), ids(LibraryFilter(duplicates = true)))
        assertEquals(listOf(2L), ids(LibraryFilter(folder = "Dars")))
        assertEquals(2L, ids(LibraryFilter(sort = SortBy.BIG)).first())
        assertEquals(listOf(2L), ids(LibraryFilter(query = "dars")))
        val library = buildLibrary(rows, listOf("Bo'sh"), LibraryFilter())
        assertEquals(1, library.duplicateCount)
        assertEquals(listOf("Bo'sh", "Dars"), library.folders)
        assertEquals(1, library.active.size)
        assertEquals("1.0 MB" to "1:05", bytes(1 shl 20) to duration(65))
        assertEquals("a b", Graph.cleanFolder("../a/b"))
    }
}
