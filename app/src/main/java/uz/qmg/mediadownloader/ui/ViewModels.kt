package uz.qmg.mediadownloader.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import uz.qmg.mediadownloader.App
import uz.qmg.mediadownloader.Graph
import uz.qmg.mediadownloader.data.DownloadRow
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.data.Status
import uz.qmg.mediadownloader.data.Variant
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.resolve.Resolved
import uz.qmg.mediadownloader.search.SourceState
import uz.qmg.mediadownloader.security.SecretId

data class LinkState(val text: String = "", val busy: Boolean = false, val result: Resolved? = null, val error: String? = null)

data class SearchState(
    val text: String = "", val kind: MediaKind? = null, val quality: Quality = Quality.ANY,
    val busy: Boolean = false, val loadingMore: Boolean = false, val terms: String = "",
    val items: List<MediaItem> = emptyList(), val sources: Map<String, SourceState> = emptyMap(), val page: Int = 0, val canLoadMore: Boolean = false,
)

enum class SortBy(val label: String) { NEW("Yangi avval"), OLD("Eski avval"), BIG("Katta avval"), NAME("Nomi bo‘yicha") }

data class LibraryFilter(val kind: MediaKind? = null, val folder: String? = null, val query: String = "", val sort: SortBy = SortBy.NEW, val duplicates: Boolean = false)

data class Library(
    val active: List<DownloadRow> = emptyList(), val files: List<DownloadRow> = emptyList(), val folders: List<String> = emptyList(),
    val totalImages: Int = 0, val totalVideos: Int = 0, val totalBytes: Long = 0, val duplicateCount: Int = 0, val recent: List<DownloadRow> = emptyList(), val ready: Boolean = false,
)

/** Sof funksiya: filtr, saralash va takroriylarni topish (testlarda tekshiriladi). */
fun buildLibrary(rows: List<DownloadRow>, folders: List<String>, filter: LibraryFilter): Library {
    val done = rows.filter { it.status == Status.COMPLETED }
    val groups = done.filter { it.sha256 != null }.groupBy { it.sha256 }.filterValues { it.size > 1 }
    val shown = done.filter { row ->
        (filter.kind == null || row.kind == filter.kind) && (filter.folder == null || row.folder == filter.folder) &&
            (!filter.duplicates || row.sha256 in groups) &&
            (filter.query.isBlank() || listOfNotNull(row.title, row.author, row.source, row.folder).any { it.contains(filter.query.trim(), ignoreCase = true) })
    }
    val sorted = when {
        filter.duplicates -> shown.sortedWith(compareBy({ it.sha256 }, { it.finishedAt }))
        filter.sort == SortBy.NEW -> shown.sortedByDescending { it.finishedAt }
        filter.sort == SortBy.OLD -> shown.sortedBy { it.finishedAt }
        filter.sort == SortBy.BIG -> shown.sortedByDescending { it.totalBytes }
        else -> shown.sortedBy { it.title.lowercase() }
    }
    return Library(
        active = rows.filter { it.status != Status.COMPLETED }, files = sorted, folders = (folders + done.map { it.folder }).filter { it.isNotEmpty() }.distinct().sorted(),
        totalImages = done.count { it.kind == MediaKind.IMAGE }, totalVideos = done.count { it.kind == MediaKind.VIDEO }, totalBytes = done.sumOf { it.totalBytes },
        duplicateCount = groups.values.sumOf { it.size - 1 }, recent = done.sortedByDescending { it.finishedAt }.take(10), ready = true,
    )
}

class MainViewModel(app: Application) : AndroidViewModel(app) {
    val graph = (app as App).graph
    private val messageChannel = Channel<String>(Channel.BUFFERED)
    val messages = messageChannel.receiveAsFlow()
    fun say(text: String) { messageChannel.trySend(text) }

    // ---- Havola ----
    val link = MutableStateFlow(LinkState())
    private var linkJob: Job? = null

    fun setLink(text: String) = link.update { it.copy(text = text, error = null) }

    fun resolveLink() {
        linkJob?.cancel()
        linkJob = viewModelScope.launch {
            link.update { it.copy(busy = true, result = null, error = null) }
            try {
                val result = graph.resolver.resolve(link.value.text)
                link.update { it.copy(busy = false, result = result) }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                link.update { it.copy(busy = false, error = Http.explain(e)) }
            }
        }
    }

    // ---- Qidiruv ----
    val search = MutableStateFlow(SearchState())
    private var searchJob: Job? = null

    fun setQuery(text: String) = search.update { it.copy(text = text) }
    fun setKind(kind: MediaKind?) { search.update { it.copy(kind = kind) }; if (search.value.terms.isNotEmpty()) load(search.value.terms) }
    fun setQuality(quality: Quality) { search.update { it.copy(quality = quality) }; if (search.value.terms.isNotEmpty()) load(search.value.terms) }

    fun search(text: String = search.value.text) {
        if (text.isBlank()) return
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            search.update { it.copy(text = text, busy = true, items = emptyList(), sources = emptyMap(), terms = "") }
            val plan = graph.search.understand(text)
            // Matndagi "video", "4K" kabi so'zlar filtrlarni o'zi qo'yadi
            search.update { it.copy(terms = plan.terms, kind = plan.kind ?: it.kind, quality = if (plan.quality != Quality.ANY) plan.quality else it.quality) }
            fetch(1)
        }
    }

    private fun load(terms: String) {
        searchJob?.cancel()
        searchJob = viewModelScope.launch {
            search.update { it.copy(terms = terms, busy = true, items = emptyList()) }
            fetch(1)
        }
    }

    fun loadMore() {
        val s = search.value
        if (s.busy || s.loadingMore || !s.canLoadMore) return
        searchJob = viewModelScope.launch {
            search.update { it.copy(loadingMore = true) }
            fetch(s.page + 1)
        }
    }

    private suspend fun fetch(page: Int) {
        val s = search.value
        val outcome = graph.search.search(s.terms, s.kind, s.quality, page)
        search.update {
            val all = (if (page == 1) emptyList() else it.items) + outcome.items
            it.copy(busy = false, loadingMore = false, items = all.distinctBy { item -> item.id }, sources = outcome.sources, page = page, canLoadMore = outcome.items.isNotEmpty() && page < 10)
        }
    }

    // ---- Kutubxona ----
    val filter = MutableStateFlow(LibraryFilter())
    val library = combine(graph.dao.observeAll(), graph.dao.observeFolders(), filter, ::buildLibrary)
        .flowOn(Dispatchers.Default).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), Library())
    val progress = graph.engine.progress

    fun download(item: MediaItem, variant: Variant, folder: String = "", force: Boolean = false, onAdded: () -> Unit = {}, onDuplicate: () -> Unit = {}) {
        viewModelScope.launch {
            try {
                when (graph.enqueue(item, variant, Graph.cleanFolder(folder), force)) {
                    Graph.Added.NEW -> { say("Navbatga qo‘shildi"); onAdded() }
                    Graph.Added.DUPLICATE -> onDuplicate()
                }
            } catch (e: java.io.IOException) {
                say(Http.explain(e))
            }
        }
    }

    fun pause(id: Long) { graph.scope.launch { graph.engine.pause(id) } }
    fun resume(id: Long) { graph.scope.launch { graph.resume(id) } }
    fun cancel(id: Long) { graph.scope.launch { graph.engine.cancel(id) } }
    fun pauseAll() { graph.scope.launch { graph.engine.pauseAll() } }

    fun delete(row: DownloadRow) {
        viewModelScope.launch(Dispatchers.IO) { say(if (graph.deleteFile(row)) "Fayl o‘chirildi" else "Faylni o‘chirib bo‘lmadi") }
    }

    fun move(row: DownloadRow, folder: String) {
        viewModelScope.launch(Dispatchers.IO) {
            say(if (graph.move(row, folder)) (if (folder.isBlank()) "Papkadan chiqarildi" else "«${Graph.cleanFolder(folder)}» papkasiga ko‘chirildi") else "Ko‘chirib bo‘lmadi")
        }
    }

    fun saveKey(id: SecretId, value: String?) {
        viewModelScope.launch(Dispatchers.IO) {
            val ok = runCatching { graph.secrets.put(id, value) }.isSuccess
            say(if (!ok) "Kalitni himoyalab bo‘lmadi, saqlanmadi" else if (value.isNullOrBlank()) "Kalit o‘chirildi" else "Kalit shifrlab saqlandi")
        }
    }
}
