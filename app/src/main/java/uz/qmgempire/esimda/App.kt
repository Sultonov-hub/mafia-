package uz.qmgempire.esimda

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.decode.GifDecoder
import coil.decode.ImageDecoderDecoder
import coil.decode.VideoFrameDecoder
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.EsimdaDb
import uz.qmgempire.esimda.data.Prefs
import uz.qmgempire.esimda.records.RecordsRepo
import uz.qmgempire.esimda.scan.AiEngine
import uz.qmgempire.esimda.scan.FoundFetcher
import uz.qmgempire.esimda.scan.Importer
import uz.qmgempire.esimda.scan.Jobs
import uz.qmgempire.esimda.scan.Opener

/** Ilovaning yagona bog'liqliklar to'plami. */
class Graph(val app: App) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val db = EsimdaDb.open(app)
    val dao = db.dao()
    val prefs = Prefs(app)
    val opener = Opener(app)
    val jobs = Jobs(app)
    val records = RecordsRepo(app)
    val ai = AiEngine(dao, opener, scope)
    val importer = Importer(app, dao)
}

class App : Application(), ImageLoaderFactory {
    lateinit var graph: Graph
        private set

    override fun onCreate() {
        super.onCreate()
        if (CrashActivity.isOwnProcess()) return
        CrashActivity.install(this)
        graph = Graph(this)
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CHANNEL, t("Skanerlash va tiklash"), NotificationManager.IMPORTANCE_LOW))
        graph.scope.launch { if (!graph.jobs.scanAlive()) graph.dao.closeStale() }
    }

    override fun newImageLoader() = ImageLoader.Builder(this).crossfade(true).components {
        add(FoundFetcher.Factory(graph.opener))
        add(FoundFetcher.Keys)
        add(ImageDecoderDecoder.Factory())
        add(GifDecoder.Factory())
        add(VideoFrameDecoder.Factory())
    }.build()

    companion object { const val CHANNEL = "ish" }
}
