package uz.qmg.mediadownloader

import java.io.File
import java.nio.file.Files
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import kotlin.random.Random
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import okhttp3.mockwebserver.SocketPolicy
import okio.Buffer
import org.junit.After
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.engine.DownloadEngine
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.security.FileInspector

class DownloadEngineTest {
    private val server = MockWebServer()
    private val dao = FakeDao()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val dir: File = Files.createTempDirectory("engine").toFile()
    private val published = CopyOnWriteArrayList<ByteArray>()
    private val jpeg = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte(), 0xE0.toByte()) + Random(7).nextBytes(400_000)
    @Volatile private var online = true
    private var parallel = 3
    private var free = Long.MAX_VALUE
    private lateinit var engine: DownloadEngine

    @Before fun setUp() {
        server.start()
        engine = DownloadEngine(
            dao, Http.base(), { file, _, _, _ -> published += file.readBytes(); "content://test/${published.size}" }, dir, scope,
            parallel = { parallel }, maxRetries = { 3 }, networkOk = { online }, freeBytes = { free }, backoffMs = { 10 },
        )
    }

    @After fun tearDown() { scope.cancel(); server.shutdown(); dir.deleteRecursively() }

    /** Range va If-Range so'rovlarini haqiqiy server kabi bajaradi. */
    private fun serve(body: ByteArray = jpeg, etag: String = "\"v1\"", tune: MockResponse.(Int) -> Unit = {}) {
        val n = AtomicInteger()
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val from = request.getHeader("Range")?.removePrefix("bytes=")?.substringBefore('-')?.toInt()
                val fresh = request.getHeader("If-Range")?.let { it == etag } ?: true
                val response = MockResponse().setHeader("Content-Type", "image/jpeg").setHeader("ETag", etag)
                if (from != null && fresh) response.setResponseCode(206).setHeader("Content-Range", "bytes $from-${body.size - 1}/${body.size}").setBody(Buffer().write(body, from, body.size - from))
                else response.setBody(Buffer().write(body))
                response.tune(n.incrementAndGet())
                return response
            }
        }
    }

    private suspend fun add(name: String = "a") = dao.insert(DownloadRow(url = server.url("/$name.jpg").toString(), title = name, kind = MediaKind.IMAGE))
    private suspend fun await(id: Long, status: Status) = withTimeout(20_000) { dao.rows.first { all -> all.first { it.id == id }.status == status } }.first { it.id == id }
    private suspend fun awaitProgress(id: Long) = withTimeout(20_000) { engine.progress.first { (it[id]?.done ?: 0) > 30_000 } }

    @Test fun `fayl to'liq yuklanadi va tekshiriladi`() = runBlocking {
        serve()
        val id = add()
        engine.kick()
        val row = await(id, Status.COMPLETED)
        assertArrayEquals(jpeg, published.single())
        assertEquals("image/jpeg", row.mime)
        assertEquals(jpeg.size.toLong(), row.totalBytes)
        assertEquals(64, row.sha256!!.length)
        assertTrue(dir.listFiles()!!.isEmpty())
    }

    @Test fun `pauza va davom ettirish kelgan joyidan ishlaydi`() = runBlocking {
        serve { n -> if (n == 1) throttleBody(16_384, 100, TimeUnit.MILLISECONDS) }
        val id = add()
        engine.kick()
        awaitProgress(id)
        engine.pause(id)
        assertEquals(Status.PAUSED, dao.get(id)!!.status)
        val saved = File(dir, "$id.part").length()
        assertTrue(saved in 1 until jpeg.size)
        engine.resume(id)
        await(id, Status.COMPLETED)
        server.takeRequest()
        assertEquals("bytes=$saved-", server.takeRequest().getHeader("Range"))
        assertArrayEquals(jpeg, published.single())
    }

    @Test fun `uzilgan aloqa bo'lakdan davom etadi`() = runBlocking {
        serve { n -> if (n == 1) setSocketPolicy(SocketPolicy.DISCONNECT_DURING_RESPONSE_BODY) }
        val id = add()
        engine.kick()
        await(id, Status.COMPLETED)
        assertEquals(2, server.requestCount)
        assertArrayEquals(jpeg, published.single())
    }

    @Test fun `server xatosidan keyin qayta uriniladi`() = runBlocking {
        serve { n -> if (n <= 2) setResponseCode(503) }
        val id = add()
        engine.kick()
        await(id, Status.COMPLETED)
        assertEquals(3, server.requestCount)
    }

    @Test fun `urinishlar tugasa xato ko'rsatiladi va qo'lda qayta boshlanadi`() = runBlocking {
        var broken = true
        serve { if (broken) setResponseCode(500) }
        val id = add()
        engine.kick()
        val failed = await(id, Status.FAILED)
        assertTrue(failed.error!!.contains("500"))
        assertEquals(4, server.requestCount)
        broken = false
        engine.resume(id)
        await(id, Status.COMPLETED)
        Unit
    }

    @Test fun `404 da behuda urinilmaydi`() = runBlocking {
        serve { setResponseCode(404) }
        val id = add()
        engine.kick()
        await(id, Status.FAILED)
        assertEquals(1, server.requestCount)
    }

    @Test fun `veb-sahifa va soxta fayl rad etiladi`() = runBlocking {
        serve { setHeader("Content-Type", "text/html") }
        val page = add("page")
        engine.kick()
        await(page, Status.FAILED)
        serve(body = "MZ".toByteArray() + ByteArray(5_000)) // .jpg nomli Windows dasturi
        val fake = add("virus")
        engine.kick()
        assertTrue(await(fake, Status.FAILED).error!!.contains("tekshiruvdan"))
        assertTrue(published.isEmpty())
    }

    @Test fun `serverdagi fayl o'zgarsa boshidan yuklanadi`() = runBlocking {
        serve { throttleBody(16_384, 100, TimeUnit.MILLISECONDS) }
        val id = add()
        engine.kick()
        awaitProgress(id)
        engine.pause(id)
        val changed = jpeg.copyOf().also { it[100_000] = 1; it[10] = 9 }
        serve(body = changed, etag = "\"v2\"")
        engine.resume(id)
        await(id, Status.COMPLETED)
        assertArrayEquals(changed, published.single())
    }

    @Test fun `bir vaqtdagi yuklashlar chegaradan oshmaydi`() = runBlocking {
        parallel = 2
        serve { throttleBody(100_000, 60, TimeUnit.MILLISECONDS) }
        val ids = (1..5).map { add("f$it") }
        var peak = 0
        val watch = scope.async { dao.rows.collectPeak { peak = maxOf(peak, it) } }
        engine.kick()
        ids.forEach { await(it, Status.COMPLETED) }
        watch.cancel()
        assertEquals(2, peak)
        assertEquals(5, published.size)
    }

    @Test fun `internet yo'q bo'lsa kutadi, qaytganda davom etadi`() = runBlocking {
        serve()
        online = false
        val id = add()
        engine.kick()
        await(id, Status.WAITING)
        assertEquals(0, server.requestCount)
        online = true
        engine.resumeWaiting()
        await(id, Status.COMPLETED)
        Unit
    }

    @Test fun `bekor qilish chala faylni ham o'chiradi`() = runBlocking {
        serve { throttleBody(16_384, 100, TimeUnit.MILLISECONDS) }
        val id = add()
        engine.kick()
        awaitProgress(id)
        engine.cancel(id)
        assertEquals(null, dao.get(id))
        assertFalse(File(dir, "$id.part").exists())
    }

    @Test fun `joy yetmasa yuklash boshlanmaydi`() = runBlocking {
        serve()
        free = 1_000_000
        val id = add()
        engine.kick()
        assertTrue(await(id, Status.FAILED).error!!.contains("joy"))
    }

    @Test fun `o'chib qolgan jarayon tiklanadi`() = runBlocking {
        serve()
        val id = add()
        dao.setStatus(id, Status.RUNNING, null)
        engine.recover()
        engine.kick()
        await(id, Status.COMPLETED)
        assertEquals(FileInspector.detect(jpeg)!!.mime, dao.get(id)!!.mime)
    }
}

private suspend fun kotlinx.coroutines.flow.Flow<List<DownloadRow>>.collectPeak(report: (Int) -> Unit) = collect { all -> report(all.count { it.status == Status.RUNNING }) }
