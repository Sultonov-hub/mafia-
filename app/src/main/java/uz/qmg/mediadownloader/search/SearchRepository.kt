package uz.qmg.mediadownloader.search

import java.io.File
import java.security.MessageDigest
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.net.GeminiApi
import uz.qmg.mediadownloader.net.GeminiConfig
import uz.qmg.mediadownloader.net.GeminiContent
import uz.qmg.mediadownloader.net.GeminiPart
import uz.qmg.mediadownloader.net.GeminiRequest
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.net.MediaWikiApi
import uz.qmg.mediadownloader.net.OpenverseApi
import uz.qmg.mediadownloader.net.PexelsApi
import uz.qmg.mediadownloader.net.PixabayApi
import uz.qmg.mediadownloader.net.SourceBusyException
import uz.qmg.mediadownloader.security.SecretId
import uz.qmg.mediadownloader.security.Secrets

interface SearchSource {
    val name: String
    val key: SecretId? get() = null
    suspend fun search(terms: String, kind: MediaKind, page: Int): List<MediaItem>
}

class CommonsSource(private val api: MediaWikiApi, private val retryMs: Long = 1_500) : SearchSource {
    override val name = "Wikimedia Commons"
    override suspend fun search(terms: String, kind: MediaKind, page: Int): List<MediaItem> {
        // Wikimedia yuklama ko'p paytda 200 kodi bilan "too busy" xatosini qaytaradi
        repeat(3) { attempt ->
            val response = if (kind == MediaKind.IMAGE) {
                api.searchImages("filetype:bitmap $terms", 24, (page - 1) * 24)
            } else {
                api.searchVideos("filetype:video $terms", 16, (page - 1) * 16)
            }
            if (response.error == null) return response.query?.pages.orEmpty().sortedBy { it.index }.mapNotNull(Mappers::wiki)
            if (attempt < 2) delay(retryMs * (attempt + 1))
        }
        throw SourceBusyException("hozir band, birozdan keyin qayta qidiring")
    }
}

class OpenverseSource(private val api: OpenverseApi) : SearchSource {
    override val name = "Openverse"
    override suspend fun search(terms: String, kind: MediaKind, page: Int): List<MediaItem> =
        if (kind == MediaKind.VIDEO) emptyList() else api.images(terms, page).results.mapNotNull(Mappers::openverse)
}

class PexelsSource(private val api: PexelsApi, private val secrets: Secrets) : SearchSource {
    override val name = "Pexels"
    override val key = SecretId.PEXELS
    override suspend fun search(terms: String, kind: MediaKind, page: Int): List<MediaItem> {
        val token = secrets.get(SecretId.PEXELS) ?: return emptyList()
        return if (kind == MediaKind.IMAGE) api.photos(token, terms, page).photos.mapNotNull(Mappers::pexels)
        else api.videos(token, terms, page).videos.mapNotNull(Mappers::pexels)
    }
}

class PixabaySource(private val api: PixabayApi, private val secrets: Secrets) : SearchSource {
    override val name = "Pixabay"
    override val key = SecretId.PIXABAY
    override suspend fun search(terms: String, kind: MediaKind, page: Int): List<MediaItem> {
        val token = secrets.get(SecretId.PIXABAY) ?: return emptyList()
        return if (kind == MediaKind.IMAGE) api.images(token, terms.take(100), page).hits.mapNotNull(Mappers::pixabay)
        else api.videos(token, terms.take(100), page).hits.mapNotNull(Mappers::pixabay)
    }
}

/** Natijalarni 24 soat telefonda saqlaydi (Pixabay qoidasi); fayl nomi va ichida API kalit yo'q. */
class ResultCache(private val dir: File, private val now: () -> Long = System::currentTimeMillis) {
    private val json = Json { ignoreUnknownKeys = true }
    private fun file(key: String) = File(dir, MessageDigest.getInstance("SHA-256").digest(key.toByteArray()).joinToString("") { "%02x".format(it) })

    fun get(key: String): List<MediaItem>? = file(key).takeIf { it.exists() && now() - it.lastModified() < DAY }
        ?.let { runCatching { json.decodeFromString<List<MediaItem>>(it.readText()) }.getOrNull() }

    fun put(key: String, items: List<MediaItem>) {
        dir.mkdirs()
        dir.listFiles()?.filter { now() - it.lastModified() > DAY }?.forEach { it.delete() }
        runCatching { file(key).writeText(json.encodeToString(items)) }
    }

    private companion object { const val DAY = 24 * 60 * 60 * 1000L }
}

sealed interface SourceState {
    data class Ok(val count: Int) : SourceState
    data object NeedsKey : SourceState
    data class Failed(val reason: String) : SourceState
}

data class SearchOutcome(val items: List<MediaItem>, val sources: Map<String, SourceState>)

class SearchRepository(
    private val sources: List<SearchSource>,
    private val secrets: Secrets,
    private val cache: ResultCache,
    private val wikipedia: MediaWikiApi? = null,
    private val gemini: GeminiApi? = null,
) {
    /** Lug'at → Vikipediya → (kalit bo'lsa) Gemini. Har bosqich ishlamasa, oldingisi natijasi qoladi. */
    suspend fun understand(text: String): QueryPlan {
        val local = TopicUnderstanding.understand(text)
        if (local.unknown.isEmpty()) return local
        val token = secrets.get(SecretId.GEMINI)
        if (gemini != null && token != null) quietly { askGemini(gemini, token, local) }?.let { return it }
        if (wikipedia != null) {
            val topic = local.unknown.joinToString(" ")
            val page = quietly { wikipedia.englishTitle(topic) }?.query?.pages?.firstOrNull()
            val english = page?.langlinks?.firstOrNull()?.title
            if (english != null && TopicUnderstanding.titleMatches(topic, page.title)) {
                val known = local.terms.split(' ').filterNot { it in local.unknown }
                return local.copy(terms = (listOf(english.substringBefore(" (")) + known).joinToString(" "), unknown = emptyList())
            }
        }
        return local
    }

    private suspend fun askGemini(api: GeminiApi, key: String, local: QueryPlan): QueryPlan? {
        val prompt = "You turn a media search request (usually Uzbek) into a short English stock-media query. " +
            "Reply only with JSON {\"query\":\"2-5 English words\",\"kind\":\"image|video|any\"}. Request: " + local.original.take(200)
        val text = api.generate(key, GeminiRequest(listOf(GeminiContent(listOf(GeminiPart(prompt)))), GeminiConfig("application/json")))
            .candidates.firstOrNull()?.content?.parts?.joinToString("") { it.text } ?: return null
        val plan = Http.json.decodeFromString<AiPlan>(text)
        if (plan.query.isBlank()) return null
        val kind = when (plan.kind) { "image" -> MediaKind.IMAGE; "video" -> MediaKind.VIDEO; else -> local.kind }
        return local.copy(terms = plan.query.take(80), kind = kind, unknown = emptyList())
    }

    private suspend fun <T> quietly(block: suspend () -> T): T? = try {
        withTimeout(8_000) { block() }
    } catch (_: TimeoutCancellationException) {
        null
    } catch (e: CancellationException) {
        throw e
    } catch (_: Exception) {
        null
    }

    suspend fun search(terms: String, kind: MediaKind?, quality: Quality, page: Int): SearchOutcome = coroutineScope {
        val kinds = kind?.let(::listOf) ?: MediaKind.entries
        val answers = sources.map { source ->
            async {
                if (source.key != null && secrets.get(source.key!!) == null) return@async source.name to (emptyList<MediaItem>() to SourceState.NeedsKey)
                val lists = kinds.map { k -> async { runCatchingSource { cached(source, terms, k, page) } } }.awaitAll()
                val items = lists.flatMap { it.getOrDefault(emptyList()) }.filter { quality == Quality.ANY || it.bestEdge >= quality.minEdge }
                val failure = lists.firstNotNullOfOrNull { it.exceptionOrNull() }
                val state = if (items.isEmpty() && failure != null) SourceState.Failed(Http.explain(failure)) else SourceState.Ok(items.size)
                source.name to (items to state)
            }
        }.awaitAll()
        SearchOutcome(interleave(answers.map { it.second.first }), answers.associate { it.first to it.second.second })
    }

    private suspend fun cached(source: SearchSource, terms: String, kind: MediaKind, page: Int): List<MediaItem> {
        val key = "${source.name}|$kind|$page|$terms"
        withContext(Dispatchers.IO) { cache.get(key) }?.let { return it }
        val fresh = source.search(terms, kind, page)
        if (fresh.isNotEmpty()) withContext(Dispatchers.IO) { cache.put(key, fresh) }
        return fresh
    }

    private suspend fun runCatchingSource(block: suspend () -> List<MediaItem>): Result<List<MediaItem>> = try {
        Result.success(withTimeout(25_000) { block() })
    } catch (_: TimeoutCancellationException) {
        Result.failure(java.net.SocketTimeoutException())
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Result.failure(e)
    }

    companion object {
        /** Manbalarni navbatma-navbat aralashtiradi va bir xil faylni bir marta ko'rsatadi. */
        fun interleave(lists: List<List<MediaItem>>): List<MediaItem> {
            val longest = lists.maxOfOrNull { it.size } ?: 0
            return (0 until longest).flatMap { i -> lists.mapNotNull { it.getOrNull(i) } }
                .distinctBy { it.variants.firstOrNull()?.url ?: it.id }
        }
    }
}
