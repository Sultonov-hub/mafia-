package uz.qmg.mediadownloader.engine

import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import okhttp3.Call
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import uz.qmg.mediadownloader.data.DownloadDao
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.net.await
import uz.qmg.mediadownloader.security.FileInspector
import uz.qmg.mediadownloader.security.UnsafeUrlException

data class Progress(val done: Long, val total: Long, val bytesPerSecond: Long) {
    val fraction: Float? get() = if (total > 0) (done.toDouble() / total).toFloat().coerceIn(0f, 1f) else null
}

/** Tayyor faylni galereyaga joylaydi va uning manzilini qaytaradi. */
fun interface MediaSink {
    suspend fun publish(file: File, name: String, detected: FileInspector.Detected, folder: String): String
}

/** Qayta urinish foyda bermaydigan xato. */
class PermanentFailure(message: String) : Exception(message)
private class ServerBusy(message: String, val waitMs: Long) : IOException(message)

/**
 * Navbatli yuklash dvigateli. Holat Room'da, chala fayllar ichki xotirada turadi, shuning uchun
 * ilova yopilsa ham yuklash kelgan joyidan davom etadi.
 */
class DownloadEngine(
    private val dao: DownloadDao,
    private val client: OkHttpClient,
    private val sink: MediaSink,
    private val partialDir: File,
    private val scope: CoroutineScope,
    private val parallel: () -> Int,
    private val maxRetries: () -> Int,
    private val networkOk: () -> Boolean,
    private val freeBytes: () -> Long,
    private val backoffMs: (Int) -> Long = { attempt -> minOf(2_000L shl (attempt - 1).coerceAtMost(5), 60_000L) },
) {
    private val mutex = Mutex()
    private val jobs = HashMap<Long, Job>()
    private val calls = ConcurrentHashMap<Long, Call>()
    private val live = MutableStateFlow<Map<Long, Progress>>(emptyMap())
    val progress: StateFlow<Map<Long, Progress>> = live

    /** Jarayon o'ldirilgan bo'lsa, "RUNNING" bo'lib qolgan yozuvlarni navbatga qaytaradi. */
    suspend fun recover() = mutex.withLock {
        if (jobs.isEmpty()) dao.swapStatus(Status.RUNNING, Status.QUEUED)
    }

    fun kick() {
        scope.launch { fillSlots() }
    }

    private suspend fun fillSlots() = mutex.withLock {
        if (!networkOk()) {
            dao.swapStatus(Status.QUEUED, Status.WAITING)
            return@withLock
        }
        val free = parallel() - jobs.size
        if (free <= 0) return@withLock
        for (row in dao.byStatus(Status.QUEUED, free)) {
            dao.setStatus(row.id, Status.RUNNING, null)
            val job = scope.launch(start = CoroutineStart.LAZY) {
                try {
                    run(row.id)
                } finally {
                    withContext(NonCancellable) {
                        live.update { it - row.id }
                        mutex.withLock { jobs.remove(row.id) }
                    }
                    kick()
                }
            }
            jobs[row.id] = job
            job.start()
        }
    }

    suspend fun pause(id: Long) = stop(id, Status.PAUSED)

    suspend fun pauseAll() {
        listOf(Status.WAITING, Status.QUEUED, Status.RUNNING).flatMap { dao.byStatus(it, Int.MAX_VALUE) }.forEach { pause(it.id) }
    }

    suspend fun resume(id: Long) {
        val row = dao.get(id) ?: return
        if (row.status == Status.COMPLETED || row.status == Status.RUNNING) return
        dao.setStatus(id, Status.QUEUED, null)
        kick()
    }

    suspend fun resumeWaiting() {
        dao.swapStatus(Status.WAITING, Status.QUEUED)
        kick()
    }

    /** Internet yoki Wi-Fi yo'qolganda ishlayotganlarni kutish holatiga o'tkazadi. */
    suspend fun suspendForNetwork() {
        dao.byStatus(Status.RUNNING, Int.MAX_VALUE).forEach { stop(it.id, Status.WAITING) }
    }

    suspend fun cancel(id: Long) {
        stop(id, Status.PAUSED)
        partial(id).delete()
        dao.delete(id)
    }

    private suspend fun stop(id: Long, target: Status) {
        val job = mutex.withLock {
            jobs[id].also { if (it == null) park(id, target) }
        } ?: return
        job.cancel()
        calls[id]?.cancel()
        job.join()
        mutex.withLock {
            jobs.remove(id) // ish boshlanmasdan bekor qilingan bo'lsa, o'zi tozalamaydi
            park(id, target)
        }
        kick()
    }

    private suspend fun park(id: Long, target: Status) {
        val status = dao.get(id)?.status ?: return
        if (status in setOf(Status.QUEUED, Status.RUNNING, Status.WAITING)) dao.setStatus(id, target, null)
    }

    private fun partial(id: Long) = File(partialDir, "$id.part")

    private suspend fun run(id: Long) {
        var attempt = 0
        while (true) {
            val before = partial(id).length()
            try {
                transfer(dao.get(id) ?: return)
                return
            } catch (e: CancellationException) {
                throw e
            } catch (e: PermanentFailure) {
                partial(id).delete()
                dao.setStatus(id, Status.FAILED, e.message)
                return
            } catch (e: UnsafeUrlException) {
                partial(id).delete()
                dao.setStatus(id, Status.FAILED, e.message)
                return
            } catch (e: IOException) {
                currentCoroutineContext().ensureActive()
                if (!networkOk()) {
                    dao.setStatus(id, Status.WAITING, null)
                    return
                }
                attempt = if (partial(id).length() > before) 1 else attempt + 1
                if (attempt > maxRetries()) {
                    dao.setStatus(id, Status.FAILED, if (e is ServerBusy) e.message else Http.explain(e))
                    return
                }
                delay(maxOf(backoffMs(attempt), (e as? ServerBusy)?.waitMs ?: 0))
            } catch (e: RuntimeException) {
                dao.setStatus(id, Status.FAILED, Http.explain(e))
                return
            }
        }
    }

    private suspend fun transfer(row: DownloadRow) {
        partialDir.mkdirs()
        val file = partial(row.id)
        if (row.totalBytes > 0 && file.length() > row.totalBytes) file.delete()
        if (row.totalBytes == 0L || file.length() < row.totalBytes) fetch(row, file)
        finish(row, file)
    }

    private suspend fun fetch(row: DownloadRow, file: File) {
        val have = file.length()
        val request = Request.Builder().url(row.url).header("Accept-Encoding", "identity").apply {
            if (have > 0) {
                header("Range", "bytes=$have-")
                row.validator?.let { header("If-Range", it) }
            }
        }.build()
        val call = client.newCall(request)
        calls[row.id] = call
        try {
            call.await().use { response -> receive(row, file, have, response) }
        } finally {
            calls.remove(row.id)
        }
    }

    private suspend fun receive(row: DownloadRow, file: File, have: Long, response: Response) {
        when (response.code) {
            200, 206 -> Unit
            416 -> {
                file.delete()
                throw IOException("Range rad etildi, boshidan boshlanadi")
            }
            408, 425, 429, in 500..599 -> {
                val wait = response.header("Retry-After")?.toLongOrNull()?.coerceIn(0, 120)?.times(1000) ?: 0
                throw ServerBusy(Http.explainCode(response.code), wait)
            }
            else -> throw PermanentFailure(Http.explainCode(response.code))
        }
        if (response.header("Content-Type").orEmpty().startsWith("text/html")) {
            throw PermanentFailure("Havola fayl o‘rniga veb-sahifa qaytardi")
        }
        val body = response.body ?: throw IOException("Bo‘sh javob")
        val range = Regex("bytes (\\d+)-\\d+/(\\d+|\\*)").find(response.header("Content-Range").orEmpty())
        val appending = response.code == 206 && have > 0
        if (appending && range != null && range.groupValues[1].toLong() != have) {
            file.delete()
            throw IOException("Server noto‘g‘ri bo‘lakni yubordi")
        }
        var done = if (appending) have else 0
        val total = range?.groupValues?.get(2)?.toLongOrNull() ?: body.contentLength().let { if (it >= 0) it + done else 0 }
        // Chala fayl va galereyadagi nusxa bir muddat birga turadi
        if (total > 0 && freeBytes() < (total - done) + total + RESERVE) throw PermanentFailure("Telefon xotirasida joy yetarli emas")
        val validator = response.header("ETag")?.takeUnless { it.startsWith("W/") } ?: response.header("Last-Modified")
        dao.setProgress(row.id, done, total, validator)

        val meter = SpeedMeter(done)
        var savedAt = System.nanoTime()
        var shownAt = 0L
        try { FileOutputStream(file, appending).use { output ->
            val input = body.byteStream()
            val buffer = ByteArray(64 * 1024)
            while (true) {
                currentCoroutineContext().ensureActive()
                val n = input.read(buffer)
                if (n < 0) break
                output.write(buffer, 0, n)
                done += n
                val now = System.nanoTime()
                if (now - shownAt > 200_000_000) {
                    shownAt = now
                    live.update { it + (row.id to Progress(done, total, meter.update(done, now))) }
                }
                if (now - savedAt > 1_500_000_000) {
                    savedAt = now
                    dao.setProgress(row.id, done, total, validator)
                }
            }
        } } finally {
            withContext(NonCancellable) { dao.setProgress(row.id, done, total, validator) }
        }
        if (total > 0 && done < total) throw IOException("Aloqa uzildi: $done / $total")
        if (total > 0 && done > total) {
            file.delete()
            throw IOException("Hajm mos kelmadi")
        }
    }

    private suspend fun finish(row: DownloadRow, file: File) = withContext(Dispatchers.IO) {
        val detected = FileInspector.detect(file) ?: throw PermanentFailure("Fayl tekshiruvdan o‘tmadi: bu rasm yoki video emas")
        val sha = FileInspector.sha256(file)
        val name = FileInspector.safeName(row.title, row.id, detected.extension)
        val uri = sink.publish(file, name, detected, row.folder)
        withContext(NonCancellable) {
            dao.complete(row.id, file.length(), detected.mime, detected.kind, name, uri, sha, System.currentTimeMillis())
            file.delete()
        }
        Unit
    }

    private class SpeedMeter(private var bytes: Long) {
        private var time = System.nanoTime()
        private var speed = 0.0
        fun update(done: Long, now: Long): Long {
            val seconds = (now - time) / 1e9
            if (seconds >= 0.5) {
                val current = (done - bytes) / seconds
                speed = if (speed == 0.0) current else speed * 0.6 + current * 0.4
                bytes = done
                time = now
            }
            return speed.toLong()
        }
    }

    private companion object { const val RESERVE = 20L * 1024 * 1024 }
}
