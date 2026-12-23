package uz.qmgempire.esimda.scan

import android.app.Notification
import android.content.Context
import android.content.pm.ServiceInfo
import androidx.core.app.NotificationCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.ForegroundInfo
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkInfo
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import java.io.File
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.NonCancellable
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import uz.qmgempire.esimda.App
import uz.qmgempire.esimda.R
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.Mode
import uz.qmgempire.esimda.data.RunState
import uz.qmgempire.esimda.data.Session

data class RecoverState(val batch: Long, val done: Int, val total: Int, val current: String = "", val running: Boolean = true)

/** Uzoq ishlarni ilova yopilsa ham davom etadigan qilib boshqaradi. */
class Jobs(private val ctx: Context) {
    val scan = MutableStateFlow<ScanState?>(null)
    val recover = MutableStateFlow<RecoverState?>(null)
    private val wm get() = WorkManager.getInstance(ctx)

    suspend fun scanAlive() = withContext(Dispatchers.IO) { wm.getWorkInfosForUniqueWork("scan").get().any { it.state == WorkInfo.State.RUNNING || it.state == WorkInfo.State.ENQUEUED } }

    fun startScan(r: ScanRequest) {
        scan.value = ScanState(0, r.mode, phase = t("Boshlanmoqda"))
        wm.enqueueUniqueWork("scan", ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<ScanWorker>().setInputData(workDataOf(
            "mode" to r.mode.name, "kinds" to r.kinds.map { it.name }.toTypedArray(), "containers" to r.containers, "duplicates" to r.duplicates, "uri" to r.uri, "name" to r.name)).build())
    }

    fun stopScan() { wm.cancelUniqueWork("scan") }

    /** Tanlangan fayllar ro'yxati katta bo'lishi mumkin, shuning uchun fayl orqali beriladi. */
    fun startRecover(ids: List<Long>, destination: String?): Long {
        val batch = System.currentTimeMillis()
        File(ctx.noBackupFilesDir, "recover-$batch").writeText(ids.joinToString("\n"))
        recover.value = RecoverState(batch, 0, ids.size)
        wm.enqueueUniqueWork("recover", ExistingWorkPolicy.APPEND_OR_REPLACE, OneTimeWorkRequestBuilder<RecoverWorker>().setInputData(workDataOf("batch" to batch, "dest" to destination)).build())
        return batch
    }

    fun autoSnapshot(on: Boolean) {
        if (on) wm.enqueueUniquePeriodicWork("snapshot", ExistingPeriodicWorkPolicy.UPDATE, PeriodicWorkRequestBuilder<SnapshotWorker>(1, TimeUnit.DAYS).build()) else wm.cancelUniqueWork("snapshot")
    }
}

private fun CoroutineWorker.info(title: String, text: String, fraction: Float?): ForegroundInfo {
    val n: Notification = NotificationCompat.Builder(applicationContext, App.CHANNEL).setSmallIcon(R.drawable.ic_stat).setContentTitle(title).setContentText(text).setOngoing(true).setOnlyAlertOnce(true)
        .setProgress(100, ((fraction ?: 0f) * 100).toInt(), fraction == null)
        .setContentIntent(android.app.PendingIntent.getActivity(applicationContext, 0, applicationContext.packageManager.getLaunchIntentForPackage(applicationContext.packageName), android.app.PendingIntent.FLAG_IMMUTABLE)).build()
    return ForegroundInfo(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
}

class ScanWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val g = (applicationContext as App).graph
        val req = ScanRequest(Mode.valueOf(inputData.getString("mode")!!), inputData.getStringArray("kinds")!!.map(Kind::valueOf).toSet(),
            inputData.getBoolean("containers", true), inputData.getBoolean("duplicates", true), inputData.getString("uri"), inputData.getString("name").orEmpty())
        val id = g.dao.addSession(Session(mode = req.mode, startedAt = System.currentTimeMillis(), note = req.name))
        // Fon rejimida ishga tushirishga ruxsat bo'lmasa ham skanerlash davom etadi
        runCatching { setForeground(info(req.mode.title, "", null)) }
        var shown = 0L
        val scanner = Scanner(applicationContext, g.dao, g.opener, id, req) { s ->
            g.jobs.scan.value = s
            val now = System.currentTimeMillis()
            if (now - shown > 1500) { shown = now; runCatching { setForegroundAsync(info(req.mode.title, s.phase, s.fraction)) } }
        }
        var end = RunState.DONE
        var error: String? = null
        try {
            scanner.run()
        } catch (e: CancellationException) {
            end = RunState.STOPPED
        } catch (e: Exception) {
            end = RunState.FAILED
            error = e.message ?: e.javaClass.simpleName
        }
        withContext(NonCancellable) {
            val s = scanner.snapshot
            g.dao.update(g.dao.session(id)!!.copy(finishedAt = System.currentTimeMillis(), state = end, scanned = s.scanned, found = g.dao.countFound(id), recoverable = g.dao.countRecoverable(id), note = error ?: req.name))
            g.jobs.scan.value = s.copy(running = false, error = error, fraction = if (end == RunState.DONE) 1f else s.fraction)
        }
        Result.success()
    }
}

class RecoverWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val g = (applicationContext as App).graph
        val batch = inputData.getLong("batch", 0)
        val list = File(applicationContext.noBackupFilesDir, "recover-$batch")
        val ids = runCatching { list.readLines().mapNotNull(String::toLongOrNull) }.getOrDefault(emptyList())
        runCatching { setForeground(info(t("Fayllar tiklanmoqda"), "", 0f)) }
        val saver = Saver(applicationContext, g.opener)
        ids.forEachIndexed { i, id ->
            if (isStopped) return@forEachIndexed
            val f = g.dao.found(id) ?: return@forEachIndexed
            g.jobs.recover.value = RecoverState(batch, i, ids.size, f.name)
            g.dao.addRecovered(saver.save(f, batch, inputData.getString("dest")))
            if (i % 10 == 0) runCatching { setForegroundAsync(info(t("Fayllar tiklanmoqda"), f.name, i.toFloat() / ids.size)) }
        }
        list.delete()
        g.jobs.recover.value = RecoverState(batch, ids.size, ids.size, running = false)
        Result.success()
    }
}

class SnapshotWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val g = (applicationContext as App).graph
        if (g.prefs.flow.first().autoSnapshot) runCatching { g.records.snapshotAll() }
        return Result.success()
    }
}
