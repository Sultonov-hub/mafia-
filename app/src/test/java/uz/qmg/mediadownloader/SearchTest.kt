package uz.qmg.mediadownloader

import java.nio.file.Files
import kotlinx.coroutines.runBlocking
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.data.Variant
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.net.OpenverseResponse
import uz.qmg.mediadownloader.net.PexelsPhotos
import uz.qmg.mediadownloader.net.PexelsVideos
import uz.qmg.mediadownloader.net.PixabayImages
import uz.qmg.mediadownloader.net.PixabayVideos
import uz.qmg.mediadownloader.net.WikiResponse
import uz.qmg.mediadownloader.search.CommonsSource
import uz.qmg.mediadownloader.search.Mappers
import uz.qmg.mediadownloader.search.PexelsSource
import uz.qmg.mediadownloader.search.ResultCache
import uz.qmg.mediadownloader.search.SearchRepository
import uz.qmg.mediadownloader.search.SearchSource
import uz.qmg.mediadownloader.search.SourceState
import uz.qmg.mediadownloader.search.TopicUnderstanding
import uz.qmg.mediadownloader.security.SecretId

class SearchTest {
    private fun terms(text: String) = TopicUnderstanding.understand(text).terms

    @Test fun `mavzu o'zbekchadan tushuniladi`() {
        val plan = TopicUnderstanding.understand("4K tog‘ videosi")
        assertEquals("mountain", plan.terms)
        assertEquals(MediaKind.VIDEO, plan.kind)
        assertEquals(Quality.UHD, plan.quality)
        assertEquals("Amir Timur", terms("Amir Temur haqida rasmlar"))
        assertEquals("historical figures portrait", terms("Tarixiy shaxslar"))
        assertEquals("car", terms("Avtomobillar"))
        assertEquals("nature landscape", terms("Tabiat"))
        assertEquals("technology", terms("Texnologiyalar"))
        assertEquals("artificial intelligence", terms("Sun’iy intellekt"))
        assertEquals("artificial intelligence", terms("AI"))
        assertEquals("black car", terms("qora mashinaning surati"))
        assertEquals("sports car", terms("sport mashinalari"))
        assertEquals("Samarkand", terms("Самарқанд"))
        assertEquals("sunset sea", terms("quyosh botishi dengizda"))
        assertEquals(Quality.FULL_HD, TopicUnderstanding.understand("full hd futbol").quality)
        assertEquals(listOf("ronaldo"), TopicUnderstanding.understand("Ronaldo rasmi").unknown)
        assertEquals("ronaldo", terms("Ronaldo rasmi"))
        assertTrue(TopicUnderstanding.titleMatches("Jaloliddin Rumiy", "Jaloliddin Rumiy"))
        assertTrue(!TopicUnderstanding.titleMatches("kompozitsiya", "Alisher Navoiy"))
    }

    private inline fun <reified T> json(text: String): T = Http.json.decodeFromString(text)

    @Test fun `Wikimedia javobi o'qiladi`() {
        val r = json<WikiResponse>("""{"batchcomplete":true,"query":{"pages":[{"pageid":5,"ns":6,"title":"File:Registan square.webm","index":1,"videoinfo":[{"size":9000,"width":3840,"height":2160,"duration":12.4,"thumburl":"https://u.org/t.jpg","url":"https://u.org/o.webm","descriptionurl":"https://commons.wikimedia.org/wiki/File:R","mime":"video/webm",
            "extmetadata":{"LicenseShortName":{"value":"CC BY-SA 4.0","source":"x"},"Artist":{"value":"<a href=\"#\">Ali &amp; Vali</a>"},"DateTimeOriginal":{"value":2020}},
            "derivatives":[{"src":"https://u.org/o.webm","type":"video/webm; codecs=\"vp9\"","width":3840,"height":2160},{"src":"https://u.org/720.webm","type":"video/webm; codecs=\"vp9, opus\"","transcodekey":"720p.vp9.webm","width":1280,"height":720,"bandwidth":1}]}]}]}}""")
        val item = Mappers.wiki(r.query!!.pages.single())!!
        assertEquals("Registan square", item.title)
        assertEquals("Ali & Vali", item.author)
        assertEquals("CC BY-SA 4.0", item.license)
        assertEquals(listOf("Asl nusxa", "720p"), item.variants.map { it.label })
        assertEquals(12, item.durationSec)
        val photo = Mappers.wiki(json<WikiResponse>("""{"query":{"pages":[{"title":"File:B.jpg","imageinfo":[{"url":"https://u.org/b.jpg","thumburl":"https://u.org/thumb/a/ab/B.jpg/500px-B.jpg?utm=1","mime":"image/jpeg","width":4000,"height":2000}]}]}}""").query!!.pages.single())!!
        assertEquals(listOf(4000, 1920, 1280), photo.variants.map { it.width })
        assertEquals("https://u.org/thumb/a/ab/B.jpg/1280px-B.jpg", photo.variants.last().url)
        val svg = json<WikiResponse>("""{"query":{"pages":[{"title":"File:A.svg","imageinfo":[{"url":"https://u.org/a.svg","mime":"image/svg+xml","width":10,"height":10}]}]}}""")
        assertNull(Mappers.wiki(svg.query!!.pages.single()))
    }

    @Test fun `Pexels va Pixabay javoblari o'qiladi`() {
        val photo = Mappers.pexels(json<PexelsPhotos>("""{"page":1,"photos":[{"id":1,"width":4000,"height":3000,"url":"https://www.pexels.com/photo/x-1/","photographer":"P","src":{"original":"https://i.p.com/1.jpeg","medium":"https://i.p.com/m.jpeg"},"alt":"Tog"}]}""").photos.single())!!
        assertEquals(listOf(4000, 1920, 1280), photo.variants.map { it.longEdge })
        val video = Mappers.pexels(json<PexelsVideos>("""{"videos":[{"id":2,"width":1920,"url":"https://www.pexels.com/video/blue-sea-2/","image":"https://i","duration":9,"user":{"id":1,"name":"U"},"video_files":[{"id":1,"quality":"sd","file_type":"video/mp4","width":640,"height":360,"link":"https://a","fps":25.0},{"id":2,"quality":null,"file_type":"video/mp4","width":3840,"height":2160,"link":"https://b"},{"id":3,"quality":"hls","file_type":"video/mp4","width":null,"height":null,"link":"https://c"}]}]}""").videos.single())!!
        assertEquals("Blue sea", video.title)
        assertEquals(listOf("2160p", "360p"), video.variants.map { it.label })
        val image = Mappers.pixabay(json<PixabayImages>("""{"total":1,"hits":[{"id":3,"pageURL":"https://pixabay.com/photos/a-3/","tags":"gul","user":"u","webformatURL":"https://w","webformatWidth":640,"webformatHeight":480,"largeImageURL":"https://l","imageWidth":6000,"imageHeight":4500}]}""").hits.single())!!
        assertEquals("sayt bergan haqiqiy o'lcham", 1280, image.bestEdge)
        val clip = Mappers.pixabay(json<PixabayVideos>("""{"hits":[{"id":4,"tags":"t","duration":5,"user":"u","videos":{"large":{"url":"","width":0,"height":0,"size":0},"medium":{"url":"https://m","width":1920,"height":1080,"size":77,"thumbnail":"https://t"}}}]}""").hits.single())!!
        assertEquals(77L, clip.variants.single().sizeBytes)
    }

    @Test fun `Openverse javobi o'qiladi`() {
        val all = json<OpenverseResponse>("""{"result_count":2,"results":[{"id":"a","title":null,"url":"https://f/1.jpg","thumbnail":"https://t","creator":"C","license":"by","license_version":"2.0","license_url":"https://cc","foreign_landing_url":"https://flickr.com/1","width":2000,"height":1000,"filetype":null},{"id":"b","url":"https://f/2.svg","license":"cc0"}]}""")
            .results.mapNotNull(Mappers::openverse)
        assertEquals("CC BY 2.0", all.single().license)
        assertEquals(Quality.FULL_HD, Quality.of(all.single().bestEdge))
    }

    private fun item(id: String, edge: Int) = MediaItem(id, MediaKind.IMAGE, id, null, "", "s", variants = listOf(Variant("v", "https://x/$id", width = edge)))
    private fun source(title: String, block: () -> List<MediaItem>) = object : SearchSource {
        override val name = title
        override suspend fun search(terms: String, kind: MediaKind, page: Int) = block()
    }

    @Test fun `bitta manba yiqilsa boshqalari ishlaydi, sifat filtri to'g'ri`() = runBlocking {
        val cache = ResultCache(Files.createTempDirectory("c").toFile())
        val repo = SearchRepository(
            listOf(source("A") { listOf(item("1", 4000), item("2", 800)) }, source("B") { throw java.net.UnknownHostException() }, source("C") { listOf(item("1", 4000), item("3", 2000)) }, PexelsSource(Http.api(Http.base(), "https://localhost/"), FakeSecrets())),
            FakeSecrets(), cache,
        )
        val all = repo.search("x", MediaKind.IMAGE, Quality.ANY, 1)
        assertEquals(listOf("1", "2", "3"), all.items.map { it.id })
        assertTrue(all.sources["B"] is SourceState.Failed)
        assertEquals(SourceState.NeedsKey, all.sources["Pexels"])
        assertEquals(listOf("1"), repo.search("x", MediaKind.IMAGE, Quality.UHD, 1).items.map { it.id })
    }

    @Test fun `band manba qayta so'raladi, baribir band bo'lsa ochiq aytiladi`() = runBlocking {
        val server = MockWebServer().apply { start() }
        val busy = """{"error":{"code":"cirrussearch-too-busy-error","info":"busy"}}"""
        val source = CommonsSource(Http.api(Http.base(), server.url("/").toString()), retryMs = 1)
        server.enqueue(MockResponse().setBody(busy))
        server.enqueue(MockResponse().setBody("""{"query":{"pages":[{"title":"File:B.jpg","imageinfo":[{"url":"https://u.org/b.jpg","mime":"image/jpeg","width":10,"height":10}]}]}}"""))
        assertEquals(1, source.search("x", MediaKind.IMAGE, 1).size)
        repeat(3) { server.enqueue(MockResponse().setBody(busy)) }
        val outcome = SearchRepository(listOf(source), FakeSecrets(), ResultCache(Files.createTempDirectory("c").toFile())).search("y", MediaKind.IMAGE, Quality.ANY, 1)
        assertTrue((outcome.sources.values.single() as SourceState.Failed).reason.contains("band"))
        server.shutdown()
    }

    @Test fun `kesh 24 soatdan keyin eskiradi va kalitni saqlamaydi`() {
        var now = System.currentTimeMillis()
        val dir = Files.createTempDirectory("c").toFile()
        val cache = ResultCache(dir) { now }
        cache.put("k", listOf(item("1", 10)))
        assertEquals(1, cache.get("k")!!.size)
        now += 25 * 3600 * 1000L
        assertNull(cache.get("k"))
    }

    @Test fun `noma'lum mavzu Vikipediyadan, kalit bo'lsa Gemini orqali tushuniladi`() = runBlocking {
        val server = MockWebServer().apply { start() }
        val base = server.url("/").toString()
        val cache = ResultCache(Files.createTempDirectory("c").toFile())
        server.enqueue(MockResponse().setBody("""{"query":{"pages":[{"pageid":1,"title":"Jaloliddin Rumiy","langlinks":[{"lang":"en","title":"Rumi"}]}]}}"""))
        assertEquals("Rumi", SearchRepository(emptyList(), FakeSecrets(), cache, wikipedia = Http.api(Http.base(), base)).understand("Jaloliddin Rumiy").terms)
        server.takeRequest()
        server.enqueue(MockResponse().setBody("""{"candidates":[{"content":{"parts":[{"text":"{\"query\":\"old mill\",\"kind\":\"video\"}"}],"role":"model"}}]}"""))
        val plan = SearchRepository(emptyList(), FakeSecrets(mapOf(SecretId.GEMINI to "k")), cache, gemini = Http.api(Http.base(), base)).understand("eski tegirmonlar")
        assertEquals("old mill" to MediaKind.VIDEO, plan.terms to plan.kind)
        val request = server.takeRequest()
        assertEquals("k", request.getHeader("x-goog-api-key"))
        assertTrue(!request.path!!.contains("key="))
        server.enqueue(MockResponse().setResponseCode(500))
        assertEquals("old tegirmonlar", SearchRepository(emptyList(), FakeSecrets(mapOf(SecretId.GEMINI to "k")), cache, gemini = Http.api(Http.base(), base)).understand("eski tegirmonlar").terms)
        server.shutdown()
    }
}
