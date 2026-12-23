package uz.qmg.mediadownloader

import android.app.Application
import android.content.Context
import android.os.Build
import androidx.room.Room
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.decode.GifDecoder
import coil.decode.ImageDecoderDecoder
import coil.decode.VideoFrameDecoder
import java.io.File
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.launch
import uz.qmg.mediadownloader.data.AppDatabase
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.FolderRow
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.Settings
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.data.Variant
import uz.qmg.mediadownloader.engine.DownloadEngine
import uz.qmg.mediadownloader.engine.DownloadService
import uz.qmg.mediadownloader.engine.GallerySink
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.net.MediaWikiApi
import uz.qmg.mediadownloader.net.NetState
import uz.qmg.mediadownloader.net.NetworkMonitor
import uz.qmg.mediadownloader.net.PexelsApi
import uz.qmg.mediadownloader.net.PixabayApi
import uz.qmg.mediadownloader.resolve.DirectProbe
import uz.qmg.mediadownloader.resolve.LinkResolver
import uz.qmg.mediadownloader.resolve.defaultAdapters
import uz.qmg.mediadownloader.search.CommonsSource
import uz.qmg.mediadownloader.search.OpenverseSource
import uz.qmg.mediadownloader.search.PexelsSource
import uz.qmg.mediadownloader.search.PixabaySource
import uz.qmg.mediadownloader.search.ResultCache
import uz.qmg.mediadownloader.search.SearchRepository
import uz.qmg.mediadownloader.security.SecretStore
import uz.qmg.mediadownloader.security.UrlGuard

class App : Application(), ImageLoaderFactory {
    val graph: Graph by lazy { Graph(this) }

    override fun onCreate() {
        super.onCreate()
        graph.start()
    }

    override fun newImageLoader(): ImageLoader = ImageLoader.Builder(this)
        .okHttpClient { graph.http }
        .components {
            add(VideoFrameDecoder.Factory())
            if (Build.VERSION.SDK_INT >= 28) add(ImageDecoderDecoder.Factory()) else add(GifDecoder.Factory())
        }
        .crossfade(true)
        .build()
}

/** Bog'liqliklar bir joyda qo'lda yig'iladi. */
class Graph(private val context: Context) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    val http = Http.secure()
    val settings = Settings(context)
    val secrets = SecretStore(context)
    val dao = Room.databaseBuilder(context, AppDatabase::class.java, "qmg.db").build().downloads()
    val gallery = GallerySink(context)
    private val network = NetworkMonitor(context)

    val networkOk: Flow<Boolean> = combine(network.state, settings.prefs) { net, prefs -> allowed(net, prefs.wifiOnly) }.distinctUntilChanged()
    private fun allowed(net: NetState, wifiOnly: Boolean) = net.online && (!wifiOnly || net.unmetered)

    val engine = DownloadEngine(
        dao = dao, client = http, sink = gallery, partialDir = File(context.filesDir, "partial"), scope = scope,
        parallel = { settings.prefs.value.parallel },
        maxRetries = { settings.prefs.value.retries },
        networkOk = { allowed(network.state.value, settings.prefs.value.wifiOnly) },
        freeBytes = { context.filesDir.usableSpace },
    )

    private val commons: MediaWikiApi = Http.api(http, "https://commons.wikimedia.org/")
    private val pexels: PexelsApi = Http.api(http, "https://api.pexels.com/")
    private val pixabay: PixabayApi = Http.api(http, "https://pixabay.com/")

    val search = SearchRepository(
        sources = listOf(CommonsSource(commons), PexelsSource(pexels, secrets), PixabaySource(pixabay, secrets), OpenverseSource(Http.api(http, "https://api.openverse.org/"))),
        secrets = secrets,
        cache = ResultCache(File(context.cacheDir, "search")),
        wikipedia = Http.api(http, "https://uz.wikipedia.org/"),
        gemini = Http.api(http, "https://generativelanguage.googleapis.com/"),
    )
    val resolver = LinkResolver(
        defaultAdapters(DirectProbe(http), Http.api(http, "https://localhost/"), commons, Http.api(http, "https://archive.org/"), pexels, pixabay, secrets),
    )

    fun start() {
        scope.launch {
            engine.recover()
            networkOk.collect { ok ->
                if (ok) {
                    dao.swapStatus(Status.WAITING, Status.QUEUED)
                    if (dao.count(Status.QUEUED) > 0) launchQueue()
                } else {
                    engine.suspendForNetwork()
                    engine.kick()
                }
            }
        }
        scope.launch { // parallel sonini oshirish darhol kuchga kiradi
            settings.prefs.drop(1).collect { engine.kick() }
        }
    }

    fun launchQueue() {
        DownloadService.start(context, settings.prefs.value.wifiOnly)
        engine.kick()
    }

    enum class Added { NEW, DUPLICATE }

    /** Faqat foydalanuvchi tugmani bosganda chaqiriladi. */
    suspend fun enqueue(item: MediaItem, variant: Variant, folder: String = "", force: Boolean = false): Added {
        UrlGuard.parse(variant.url)
        val known = dao.byUrl(variant.url)
        if (known != null && !force && (known.status != Status.COMPLETED || known.contentUri?.let(gallery::exists) == true)) return Added.DUPLICATE
        dao.insert(
            DownloadRow(
                url = variant.url, title = item.title, kind = item.kind, quality = variant.label, source = item.source, pageUrl = item.pageUrl,
                author = item.author, license = item.license, thumbUrl = item.thumbUrl, folder = folder, totalBytes = 0, createdAt = System.currentTimeMillis(),
            ),
        )
        launchQueue()
        return Added.NEW
    }

    suspend fun resume(id: Long) {
        engine.resume(id)
        launchQueue()
    }

    suspend fun deleteFile(row: DownloadRow): Boolean {
        val gone = row.contentUri?.let(gallery::delete) ?: true
        if (gone) dao.delete(row.id)
        return gone
    }

    suspend fun move(row: DownloadRow, folder: String): Boolean {
        val clean = cleanFolder(folder)
        if (clean.isNotEmpty()) dao.addFolder(FolderRow(clean))
        val moved = row.contentUri?.let { gallery.move(it, row.kind, clean) } ?: true
        if (moved) dao.setFolder(row.id, clean)
        return moved
    }

    companion object {
        fun cleanFolder(name: String) = name.replace(Regex("[\\\\/:*?\"<>|.\\p{Cntrl}]"), " ").replace(Regex("\\s+"), " ").trim().take(40)
    }
}
