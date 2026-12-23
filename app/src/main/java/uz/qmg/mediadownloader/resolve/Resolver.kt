package uz.qmg.mediadownloader.resolve

import okhttp3.HttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Quality
import uz.qmg.mediadownloader.data.Variant
import uz.qmg.mediadownloader.net.Http
import uz.qmg.mediadownloader.net.await
import uz.qmg.mediadownloader.search.Mappers
import uz.qmg.mediadownloader.security.FileInspector
import uz.qmg.mediadownloader.security.SecretId
import uz.qmg.mediadownloader.security.UrlGuard

enum class Support(val label: String) {
    FULL("Ishlaydi"), PARTIAL("Qisman"), API_KEY("API kalit bilan"), INFO("Faqat ma’lumot")
}

/** Har bir platforma uchun HAQIQIY imkoniyat holati; ilova ichida shu ko'rinishda chiqadi. */
enum class Platform(val title: String, val support: Support, val note: String) {
    DIRECT("To‘g‘ridan-to‘g‘ri havola", Support.FULL, "Rasm yoki video faylning o‘z manzili (.jpg, .mp4, .webm …)."),
    COMMONS("Wikimedia Commons", Support.FULL, "Fayl sahifasi havolasi: barcha sifatlar, muallif va litsenziya bilan."),
    ARCHIVE("Internet Archive", Support.FULL, "Ommaga ochiq kolleksiyalardagi video va rasmlar."),
    PEXELS("Pexels", Support.API_KEY, "Rasm yoki video sahifasi havolasi, bepul kalit bilan."),
    PIXABAY("Pixabay", Support.API_KEY, "Rasm yoki video sahifasi havolasi, bepul kalit bilan."),
    TELEGRAM("Telegram", Support.PARTIAL, "Ochiq kanal posti saytda ommaga ko‘rsatgan rasm yoki video. Yopiq kanallar ishlamaydi."),
    REDDIT("Reddit", Support.PARTIAL, "i.redd.it rasmlari ishlaydi. Post havolasida faqat ma’lumot ko‘rinadi."),
    PINTEREST("Pinterest", Support.PARTIAL, "i.pinimg.com rasmlari ishlaydi. Pin havolasida faqat ma’lumot ko‘rinadi."),
    VIMEO("Vimeo", Support.API_KEY, "Rasmiy API muallif ruxsat bergan yoki o‘zingizning videolaringizni beradi."),
    X("X (Twitter)", Support.API_KEY, "Rasmiy X API kaliti bilan postdagi rasm va videolar."),
    YOUTUBE("YouTube", Support.INFO, "YouTube uchinchi tomon ilovalariga yuklashni taqiqlaydi. YouTube ilovasidagi «Yuklab olish»dan foydalaning."),
    INSTAGRAM("Instagram", Support.INFO, "Kontent login ortida va yuklash API’si yo‘q. O‘z postlaringizni Instagram’dagi «Ma’lumotlarni yuklab olish» orqali oling."),
    TIKTOK("TikTok", Support.INFO, "Rasmiy yuklash API’si yo‘q. Muallif ruxsat bergan bo‘lsa, TikTok ilovasidagi «Videoni saqlash» ishlaydi."),
    FACEBOOK("Facebook", Support.INFO, "Kontent login ortida va yuklash API’si yo‘q. O‘z ma’lumotlaringizni Facebook sozlamalaridan oling."),
    WEB("Boshqa sayt", Support.PARTIAL, "Sahifa ommaga e’lon qilgan media bo‘lsa, topib beradi."),
}

sealed interface Resolved {
    val platform: Platform

    data class Ready(override val platform: Platform, val items: List<MediaItem>) : Resolved
    data class Info(
        override val platform: Platform,
        val reason: String,
        val title: String? = null,
        val author: String? = null,
        val thumbUrl: String? = null,
        val needsKey: SecretId? = null,
    ) : Resolved
}

interface PlatformAdapter {
    val platform: Platform
    fun matches(url: HttpUrl): Boolean
    suspend fun resolve(url: HttpUrl): Resolved
}

fun HttpUrl.isOn(vararg domains: String) = domains.any { host == it || host.endsWith(".$it") }

/** Bitta kichik so'rov bilan faylning turi, hajmi va haqiqiy imzosini tekshiradi. */
class DirectProbe(private val client: OkHttpClient) {
    sealed interface Result {
        data class File(val url: String, val detected: FileInspector.Detected, val size: Long, val name: String) : Result
        data class Page(val html: String) : Result
        data class Other(val reason: String) : Result
    }

    suspend fun probe(url: HttpUrl): Result {
        val request = Request.Builder().url(url).header("Range", "bytes=0-4095").header("Accept-Encoding", "identity").build()
        client.newCall(request).await().use { response ->
            if (!response.isSuccessful) return Result.Other(Http.explainCode(response.code))
            val type = response.header("Content-Type").orEmpty().substringBefore(';').trim().lowercase()
            if (type == "text/html" || type == "application/xhtml+xml") return page(url)
            if (type.contains("mpegurl") || type.contains("dash+xml")) {
                return Result.Other("Bu oqimli video (HLS/DASH). Himoyalangan bo‘lishi mumkinligi uchun yuklanmaydi.")
            }
            val head = ByteArray(64)
            var read = 0
            response.body?.byteStream()?.let { input ->
                while (read < head.size) {
                    val n = input.read(head, read, head.size - read)
                    if (n < 0) break
                    read += n
                }
            }
            val detected = FileInspector.detect(head.copyOf(read)) ?: return Result.Other("Bu havola rasm yoki video emas" + if (type.isEmpty()) "" else " ($type)")
            val size = response.header("Content-Range")?.substringAfter('/')?.toLongOrNull()
                ?: if (response.code == 200) response.header("Content-Length")?.toLongOrNull() ?: 0 else 0
            return Result.File(response.request.url.toString(), detected, size, url.pathSegments.lastOrNull().orEmpty())
        }
    }

    private suspend fun page(url: HttpUrl): Result {
        val request = Request.Builder().url(url).header("Accept", "text/html").build()
        client.newCall(request).await().use { response ->
            if (!response.isSuccessful) return Result.Other(Http.explainCode(response.code))
            val source = response.body?.source() ?: return Result.Other("Sahifa bo‘sh")
            source.request(MAX_PAGE)
            return Result.Page(source.buffer.clone().readByteArray(minOf(source.buffer.size, MAX_PAGE)).toString(Charsets.UTF_8))
        }
    }

    private companion object { const val MAX_PAGE = 768 * 1024L }
}

fun DirectProbe.Result.File.toItem(platform: Platform, pageUrl: String, title: String? = null, author: String? = null, thumb: String? = null): MediaItem {
    val clean = title?.ifBlank { null } ?: name.substringBeforeLast('.').replace(Regex("[_+-]+"), " ").trim().ifBlank { platform.title }
    return MediaItem(
        id = "url:$url", kind = detected.kind, title = clean, pageUrl = pageUrl, source = platform.title, author = author,
        thumbUrl = thumb ?: url.takeIf { detected.kind == MediaKind.IMAGE },
        variants = listOf(Variant("Asl nusxa · ${detected.extension.uppercase()}", url, detected.mime, sizeBytes = size)),
    )
}

/** Sahifaning <meta property="og:…"> teglari: sayt egasi boshqalar ko'rsatishi uchun e'lon qilgan media. */
object OpenGraph {
    private val tag = Regex("<meta\\s[^>]*>", RegexOption.IGNORE_CASE)
    private fun attribute(tag: String, name: String) =
        Regex("\\b$name\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", RegexOption.IGNORE_CASE).find(tag)?.let { it.groupValues[1].ifEmpty { it.groupValues[2] } }

    fun parse(html: String): Map<String, String> = tag.findAll(html).mapNotNull {
        val name = attribute(it.value, "property") ?: attribute(it.value, "name") ?: return@mapNotNull null
        val content = attribute(it.value, "content") ?: return@mapNotNull null
        if (name.startsWith("og:")) name.lowercase() to Mappers.plain(content) else null
    }.toList().asReversed().toMap()
}

/** Avval mos platformani topadi, topilmasa havolani oddiy fayl yoki sahifa deb tekshiradi. */
class LinkResolver(private val adapters: List<PlatformAdapter>) {
    fun platformOf(url: HttpUrl): Platform = adapters.first { it.matches(url) }.platform

    suspend fun resolve(text: String): Resolved {
        val url = UrlGuard.parse(text)
        return adapters.first { it.matches(url) }.resolve(url)
    }
}

fun MediaItem.qualityLabel(): String = if (bestEdge == 0) "" else Quality.of(bestEdge).let { if (it == Quality.ANY) "SD" else it.label }
