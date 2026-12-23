package uz.qmg.mediadownloader.engine

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.sample
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import uz.qmg.mediadownloader.App
import uz.qmg.mediadownloader.MainActivity
import uz.qmg.mediadownloader.R
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.ui.bytes

/** Navbat bo'shaguncha yuklashni oldingi planda ushlab turadi va foizni bildirishnomada ko'rsatadi. */
class DownloadService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private var watcher: Job? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel(CHANNEL, "Yuklashlar", NotificationManager.IMPORTANCE_LOW))
    }

    @OptIn(FlowPreview::class)
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val graph = (application as App).graph
        try {
            ServiceCompat.startForeground(this, NOTIFICATION, notification("Tayyorlanmoqda…", null), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC)
        } catch (_: IllegalStateException) { // fonda oldingi plan xizmati taqiqlangan: WorkManager davom ettiradi
            ResumeWorker.schedule(this, graph.settings.prefs.value.wifiOnly)
            stopSelf()
            return START_NOT_STICKY
        }
        if (intent?.action == ACTION_PAUSE_ALL) scope.launch { graph.engine.pauseAll() } else graph.engine.kick()
        if (watcher == null) {
            watcher = scope.launch {
                launch {
                    graph.dao.observeLiveCount().first { it == 0 }
                    if (graph.dao.count(Status.WAITING) > 0) ResumeWorker.schedule(applicationContext, graph.settings.prefs.value.wifiOnly)
                    ServiceCompat.stopForeground(this@DownloadService, ServiceCompat.STOP_FOREGROUND_REMOVE)
                    stopSelf()
                }
                combine(graph.dao.observeLiveCount(), graph.engine.progress.sample(700)) { count, live -> count to live.values }
                    .collect { (count, live) ->
                        if (count == 0) return@collect
                        val known = live.filter { it.total > 0 }
                        val percent = if (known.isEmpty()) null else (known.sumOf { it.done } * 100 / known.sumOf { it.total }).toInt()
                        val text = listOfNotNull("$count ta fayl", percent?.let { "$it%" }, live.sumOf { it.bytesPerSecond }.takeIf { it > 0 }?.let { "${bytes(it)}/s" })
                        getSystemService(NotificationManager::class.java).notify(NOTIFICATION, notification(text.joinToString(" · "), percent))
                    }
            }
        }
        return START_NOT_STICKY
    }

    private fun notification(text: String, percent: Int?): Notification {
        val open = PendingIntent.getActivity(
            this, 1, Intent(this, MainActivity::class.java).putExtra(MainActivity.EXTRA_TAB, "downloads").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val pause = PendingIntent.getService(
            this, 2, Intent(this, DownloadService::class.java).setAction(ACTION_PAUSE_ALL), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        return NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xFF7C4DFF.toInt())
            .setContentTitle("QMG yuklamoqda").setContentText(text)
            .setProgress(100, percent ?: 0, percent == null)
            .setOngoing(true).setOnlyAlertOnce(true).setSilent(true)
            .setContentIntent(open).addAction(0, "Hammasini to‘xtatib turish", pause)
            .build()
    }

    /** Android 15+: dataSync xizmatining kunlik vaqti tugadi, qolganini WorkManager davom ettiradi. */
    override fun onTimeout(startId: Int, fgsType: Int) {
        ResumeWorker.schedule(this, (application as App).graph.settings.prefs.value.wifiOnly)
        stopSelf()
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        private const val CHANNEL = "downloads"
        private const val NOTIFICATION = 7
        private const val ACTION_PAUSE_ALL = "uz.qmg.mediadownloader.PAUSE_ALL"

        fun start(context: Context, wifiOnly: Boolean) {
            try {
                ContextCompat.startForegroundService(context, Intent(context, DownloadService::class.java))
            } catch (_: IllegalStateException) {
                ResumeWorker.schedule(context, wifiOnly)
            }
        }
    }
}

/** Internet qaytganda, ilova yopiq bo'lsa ham, navbatni davom ettiradi. */
class ResumeWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val graph = (applicationContext as App).graph
        graph.engine.recover()
        graph.engine.resumeWaiting()
        withTimeoutOrNull(9 * 60_000L) { graph.dao.observeLiveCount().first { it == 0 } }
        val left = graph.dao.count(Status.WAITING) + graph.dao.count(Status.QUEUED) + graph.dao.count(Status.RUNNING)
        return if (left > 0) Result.retry() else Result.success()
    }

    companion object {
        fun schedule(context: Context, wifiOnly: Boolean) {
            val request = OneTimeWorkRequestBuilder<ResumeWorker>()
                .setConstraints(Constraints(if (wifiOnly) NetworkType.UNMETERED else NetworkType.CONNECTED)).build()
            WorkManager.getInstance(context).enqueueUniqueWork("resume-downloads", ExistingWorkPolicy.KEEP, request)
        }
    }
}
