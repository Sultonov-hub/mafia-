package uz.qmg.mediadownloader.resolve

import kotlinx.coroutines.CancellationException
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrl
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Variant
import uz.qmg.mediadownloader.net.ArchiveApi
import uz.qmg.mediadownloader.net.ArchiveItem
import uz.qmg.mediadownloader.net.MediaWikiApi
import uz.qmg.mediadownloader.net.OEmbed
import uz.qmg.mediadownloader.net.PexelsApi
import uz.qmg.mediadownloader.net.PixabayApi
import uz.qmg.mediadownloader.net.PlatformApi
import uz.qmg.mediadownloader.net.TweetResponse
import uz.qmg.mediadownloader.net.VimeoVideo
import uz.qmg.mediadownloader.search.Mappers
import uz.qmg.mediadownloader.security.SecretId
import uz.qmg.mediadownloader.security.Secrets
import uz.qmg.mediadownloader.security.UrlGuard

private suspend fun PlatformApi.embedOrNull(endpoint: String, url: HttpUrl): OEmbed? = try {
    oembed(endpoint, url.toString())
} catch (e: CancellationException) {
    throw e
} catch (_: Exception) {
    null
}

/** Yuklashga ruxsat bermaydigan platformalar: faqat rasmiy oEmbed ma'lumoti va sababi ko'rsatiladi. */
class InfoOnlyAdapter(
    override val platform: Platform,
    private val api: PlatformApi,
    private val domains: List<String>,
    private val oembed: String? = null,
) : PlatformAdapter {
    override fun matches(url: HttpUrl) = url.isOn(*domains.toTypedArray())
    override suspend fun resolve(url: HttpUrl): Resolved {
        val info = oembed?.let { api.embedOrNull(it, url) }
        return Resolved.Info(platform, platform.note, info?.title, info?.author, info?.thumbnail)
    }
}

/** Reddit va Pinterest: rasm serveridagi ochiq fayl yuklanadi, post sahifasi esa faqat ma'lumot. */
class ImageHostAdapter(
    override val platform: Platform,
    private val api: PlatformApi,
    private val probe: DirectProbe,
    private val pageDomains: List<String>,
    private val imageHosts: List<String>,
    private val oembed: String,
) : PlatformAdapter {
    override fun matches(url: HttpUrl) = url.isOn(*(pageDomains + imageHosts).toTypedArray())
    override suspend fun resolve(url: HttpUrl): Resolved {
        if (url.host in imageHosts) return direct(probe, platform, url)
        val info = api.embedOrNull(oembed, url)
        return Resolved.Info(platform, platform.note, info?.title, info?.author, info?.thumbnail)
    }
}

private suspend fun direct(probe: DirectProbe, platform: Platform, url: HttpUrl): Resolved = when (val r = probe.probe(url)) {
    is DirectProbe.Result.File -> Resolved.Ready(platform, listOf(r.toItem(platform, url.toString())))
    is DirectProbe.Result.Page -> Resolved.Info(platform, "Havola fayl emas, veb-sahifa ochdi.")
    is DirectProbe.Result.Other -> Resolved.Info(platform, r.reason)
}

class TelegramAdapter(private val probe: DirectProbe) : PlatformAdapter {
    override val platform = Platform.TELEGRAM
    override fun matches(url: HttpUrl) = url.isOn("t.me", "telegram.me")
    override suspend fun resolve(url: HttpUrl): Resolved {
        val path = url.pathSegments.filter { it.isNotEmpty() }.let { if (it.firstOrNull() == "s") it.drop(1) else it }
        if (path.size < 2 || path[1].toLongOrNull() == null) {
            val reason = if (path.firstOrNull() == "c" || path.firstOrNull()?.startsWith("+") == true) {
                "Bu yopiq kanal yoki guruh. Uning mediasini faqat Telegram ilovasida, a’zo sifatida ko‘rish mumkin."
            } else "Kanalning o‘zi emas, bitta post havolasi kerak (masalan t.me/kanal/123)."
            return Resolved.Info(platform, reason)
        }
        val page = probe.probe("https://t.me/${path[0]}/${path[1]}".toHttpUrl())
        if (page !is DirectProbe.Result.Page) return Resolved.Info(platform, "Post ochilmadi.")
        return published(probe, platform, url, page.html)
            ?: Resolved.Info(platform, "Bu post saytda rasm yoki videoni ommaga ko‘rsatmagan. Telegram ilovasidan foydalaning.")
    }
}

/** og:video va og:image manzillarini haqiqiy fayl ekanini tekshirib qaytaradi. */
private suspend fun published(probe: DirectProbe, platform: Platform, url: HttpUrl, html: String): Resolved? {
    val og = OpenGraph.parse(html)
    val candidates = listOfNotNull(og["og:video:secure_url"], og["og:video:url"], og["og:video"], og["og:image:secure_url"], og["og:image"])
        .distinct().filterNot { it.contains("telegram.org/img") }
    val items = candidates.mapNotNull { link ->
        val target = runCatching { (url.resolve(link) ?: return@mapNotNull null).also(UrlGuard::check) }.getOrNull() ?: return@mapNotNull null
        val file = try {
            probe.probe(target) as? DirectProbe.Result.File
        } catch (_: java.io.IOException) {
            null
        }
        file?.toItem(platform, url.toString(), og["og:title"], thumb = og["og:image"])
    }.distinctBy { it.id }
    return if (items.isEmpty()) null else Resolved.Ready(platform, items)
}

class CommonsAdapter(private val api: MediaWikiApi) : PlatformAdapter {
    override val platform = Platform.COMMONS
    override fun matches(url: HttpUrl) = title(url) != null

    override suspend fun resolve(url: HttpUrl): Resolved {
        val page = api.file(title(url)!!).query?.pages?.firstOrNull()
        val item = page?.takeIf { it.videoinfo.isNotEmpty() || it.imageinfo.isNotEmpty() }?.let(Mappers::wiki)
        return if (item != null) Resolved.Ready(platform, listOf(item))
        else Resolved.Info(platform, "Fayl topilmadi yoki turi qo‘llab-quvvatlanmaydi (rasm va video kerak).")
    }

    companion object {
        /** /wiki/File:X, #/media/File:X va ?title=File:X ko'rinishlari. */
        fun title(url: HttpUrl): String? {
            if (!url.isOn("wikimedia.org", "wikipedia.org") || url.host == "upload.wikimedia.org") return null
            val name = listOfNotNull(url.fragment?.substringAfter("/media/", ""), url.queryParameter("title"), url.pathSegments.drop(1).joinToString("/"))
                .firstOrNull { it.contains(':') && it.substringAfterLast('.', "").length in 3..4 } ?: return null
            return "File:" + name.substringAfter(':')
        }
    }
}

class ArchiveAdapter(private val api: ArchiveApi) : PlatformAdapter {
    override val platform = Platform.ARCHIVE
    override fun matches(url: HttpUrl) = url.isOn("archive.org") && url.pathSegments.size >= 2 && url.pathSegments[0] in setOf("details", "embed")

    override suspend fun resolve(url: HttpUrl): Resolved {
        val id = url.pathSegments[1]
        return map(id, api.item(id))
    }

    companion object {
        private val videoTypes = mapOf("mp4" to "video/mp4", "webm" to "video/webm", "ogv" to "video/ogg", "mkv" to "video/x-matroska", "mov" to "video/quicktime")
        /** Android ochadigan formatlar ro'yxat boshida turadi. */
        private val playable = listOf("video/mp4", "video/webm", "video/x-matroska", "video/quicktime")
        private val imageTypes = mapOf("jpg" to "image/jpeg", "jpeg" to "image/jpeg", "png" to "image/png", "gif" to "image/gif")
        private fun JsonElement?.text(): String? = when (this) {
            is JsonPrimitive -> contentOrNull
            is JsonArray -> firstOrNull().text()
            else -> null
        }

        fun map(id: String, item: ArchiveItem): Resolved {
            if (item.dark || item.metadata.isEmpty()) return Resolved.Info(Platform.ARCHIVE, "Bu material topilmadi yoki yopilgan.")
            if (item.metadata["access-restricted-item"].text() == "true") {
                return Resolved.Info(Platform.ARCHIVE, "Bu material cheklangan: uni yuklab olishga ruxsat yo‘q.", item.metadata["title"].text())
            }
            val title = item.metadata["title"].text() ?: id
            val author = item.metadata["creator"].text()
            val license = item.metadata["licenseurl"].text()
            fun link(name: String) = "https://archive.org/download".toHttpUrl().newBuilder().addPathSegment(id)
                .apply { name.split('/').forEach { addPathSegment(it) } }.build().toString()

            fun build(kind: MediaKind, key: String, name: String, variants: List<Variant>) = MediaItem(
                id = "archive:$id/$key", kind = kind, title = name, thumbUrl = "https://archive.org/services/img/$id",
                pageUrl = "https://archive.org/details/$id", source = Platform.ARCHIVE.title, author = author,
                license = if (license == null) "Ko‘rsatilmagan" else license.substringAfter("creativecommons.org/", license).trim('/'),
                licenseUrl = license, variants = variants,
            )

            val open = item.files.filter { it.private != "true" && (it.size?.toLongOrNull() ?: 0) > 0 }
            fun variant(f: uz.qmg.mediadownloader.net.ArchiveFile, mime: String): Variant {
                val w = f.width?.toDoubleOrNull()?.toInt() ?: 0
                val h = f.height?.toDoubleOrNull()?.toInt() ?: 0
                return Variant((if (h > 0) "${minOf(w, h)}p · " else "") + f.name.substringAfterLast('.').uppercase(), link(f.name), mime, w, h, f.size!!.toLong())
            }
            // Bir videoning turli formatlari bitta natijaga yig'iladi
            val videos = open.mapNotNull { f -> videoTypes[f.name.substringAfterLast('.').lowercase()]?.let { f to variant(f, it) } }
                .groupBy { it.first.name.substringBeforeLast('.').removeSuffix(".ia").removeSuffix("_512kb") }
                .entries.take(20).map { (name, files) ->
                    build(MediaKind.VIDEO, name, if (name == id) title else "$title: ${name.substringAfterLast('/')}", files.map { it.second }.sortedWith(compareBy<Variant> { playable.indexOf(it.mime).let { i -> if (i < 0) 9 else i } }.thenByDescending { it.sizeBytes }))
                }
            val images = if (videos.isNotEmpty()) emptyList() else open.filter { it.source == "original" && !it.name.startsWith("__") }
                .mapNotNull { f -> imageTypes[f.name.substringAfterLast('.').lowercase()]?.let { f to variant(f, it) } }
                .take(30).map { (f, v) -> build(MediaKind.IMAGE, f.name, "$title: ${f.name.substringAfterLast('/').substringBeforeLast('.')}", listOf(v)).copy(thumbUrl = v.url) }
            val items = videos + images
            return if (items.isEmpty()) Resolved.Info(Platform.ARCHIVE, "Bu materialda ochiq rasm yoki video yo‘q.", title, author)
            else Resolved.Ready(Platform.ARCHIVE, items)
        }
    }
}

class StockAdapter(
    override val platform: Platform,
    private val secrets: Secrets,
    private val pexels: PexelsApi,
    private val pixabay: PixabayApi,
) : PlatformAdapter {
    private val isPexels = platform == Platform.PEXELS
    private val key = if (isPexels) SecretId.PEXELS else SecretId.PIXABAY

    override fun matches(url: HttpUrl) = url.host.removePrefix("www.") == if (isPexels) "pexels.com" else "pixabay.com"
    override suspend fun resolve(url: HttpUrl): Resolved {
        val id = pageId(url) ?: return Resolved.Info(platform, "Bitta rasm yoki video sahifasining havolasini kiriting.")
        val token = secrets.get(key) ?: return Resolved.Info(platform, "Sozlamalarda bepul ${platform.title} kalitini kiriting.", needsKey = key)
        val video = url.pathSegments.any { it == "video" || it == "videos" }
        val item = when {
            isPexels && video -> Mappers.pexels(pexels.video(token, id))
            isPexels -> Mappers.pexels(pexels.photo(token, id))
            video -> pixabay.videos(token, null, id = id).hits.firstOrNull()?.let(Mappers::pixabay)
            else -> pixabay.images(token, null, id = id).hits.firstOrNull()?.let(Mappers::pixabay)
        }
        return if (item == null) Resolved.Info(platform, "Media topilmadi.") else Resolved.Ready(platform, listOf(item))
    }

    companion object {
        fun pageId(url: HttpUrl): Long? = url.pathSegments.lastOrNull { it.isNotEmpty() }?.substringAfterLast('-')?.toLongOrNull()
    }
}

class VimeoAdapter(private val api: PlatformApi, private val secrets: Secrets) : PlatformAdapter {
    override val platform = Platform.VIMEO
    override fun matches(url: HttpUrl) = url.isOn("vimeo.com")
    override suspend fun resolve(url: HttpUrl): Resolved {
        val id = url.pathSegments.firstOrNull { it.toLongOrNull() != null } ?: return Resolved.Info(platform, "Bitta video havolasini kiriting.")
        val token = secrets.get(SecretId.VIMEO)
        if (token != null) return map(url.toString(), api.vimeo("Bearer $token", id))
        val info = api.embedOrNull("https://vimeo.com/api/oembed.json", url)
        return Resolved.Info(platform, platform.note + " Buning uchun Sozlamalarga Vimeo tokenini kiriting.", info?.title, info?.author, info?.thumbnail, SecretId.VIMEO)
    }

    companion object {
        fun map(pageUrl: String, video: VimeoVideo): Resolved {
            val variants = video.download.filter { it.link.isNotEmpty() }.sortedByDescending { it.width }
                .map { Variant("${minOf(it.width, it.height)}p", it.link, it.type, it.width, it.height, it.size) }
            if (variants.isEmpty()) return Resolved.Info(Platform.VIMEO, "Muallif bu videoni yuklab olishga ruxsat bermagan.", video.name, video.user?.name, video.pictures?.baseLink)
            return Resolved.Ready(
                Platform.VIMEO,
                listOf(MediaItem("vimeo:$pageUrl", MediaKind.VIDEO, video.name, video.pictures?.baseLink, video.link.ifEmpty { pageUrl }, "Vimeo", video.user?.name, variants = variants, durationSec = video.duration)),
            )
        }
    }
}

class XAdapter(private val api: PlatformApi, private val secrets: Secrets) : PlatformAdapter {
    override val platform = Platform.X
    override fun matches(url: HttpUrl) = url.isOn("x.com", "twitter.com")
    override suspend fun resolve(url: HttpUrl): Resolved {
        val at = url.pathSegments.indexOf("status")
        val id = url.pathSegments.getOrNull(at + 1)?.takeIf { at >= 0 && it.toLongOrNull() != null }
            ?: return Resolved.Info(platform, "Post havolasini kiriting (x.com/…/status/…).")
        val token = secrets.get(SecretId.X)
            ?: return Resolved.Info(platform, platform.note + " Kalitni Sozlamalarga kiriting (X API pullik bo‘lishi mumkin).", needsKey = SecretId.X)
        return map(url.toString(), api.tweet("Bearer $token", id))
    }

    companion object {
        fun map(pageUrl: String, response: TweetResponse): Resolved {
            val author = response.includes?.users?.firstOrNull()?.username?.let { "@$it" }
            val title = response.data?.text?.replace(Regex("https://t\\.co/\\S+"), "")?.trim()?.ifEmpty { null } ?: "X posti"
            val items = response.includes?.media.orEmpty().mapNotNull { m ->
                val variants = if (m.type == "photo") {
                    listOfNotNull(m.url?.let { Variant("Asl nusxa", "$it?name=orig", null, m.width, m.height) })
                } else {
                    m.variants.filter { it.type == "video/mp4" }.sortedByDescending { it.bitRate }.map { v ->
                        val size = Regex("/(\\d+)x(\\d+)/").find(v.url)?.groupValues?.drop(1)?.map(String::toInt)
                        val w = size?.get(0) ?: m.width
                        val h = size?.get(1) ?: m.height
                        Variant("${minOf(w, h)}p", v.url, v.type, w, h)
                    }
                }
                if (variants.isEmpty()) null
                else MediaItem("x:${m.key}", if (m.type == "photo") MediaKind.IMAGE else MediaKind.VIDEO, title, m.preview ?: m.url, pageUrl, "X (Twitter)", author, variants = variants, durationSec = m.durationMs / 1000)
            }
            return if (items.isEmpty()) Resolved.Info(Platform.X, "Bu postda rasm yoki video yo‘q.", title, author) else Resolved.Ready(Platform.X, items)
        }
    }
}

/** Ro'yxat oxirida turadi: fayl bo'lsa yuklaydi, sahifa bo'lsa e'lon qilingan mediani izlaydi. */
class WebAdapter(private val probe: DirectProbe) : PlatformAdapter {
    override val platform = Platform.WEB
    override fun matches(url: HttpUrl) = true
    override suspend fun resolve(url: HttpUrl): Resolved = when (val r = probe.probe(url)) {
        is DirectProbe.Result.File -> Resolved.Ready(Platform.DIRECT, listOf(r.toItem(Platform.DIRECT, url.toString())))
        is DirectProbe.Result.Page -> published(probe, platform, url, r.html)
            ?: Resolved.Info(platform, "Sahifa ochiq rasm yoki video e’lon qilmagan. Faylning o‘z havolasini kiriting.")
        is DirectProbe.Result.Other -> Resolved.Info(platform, r.reason)
    }
}

fun defaultAdapters(
    probe: DirectProbe, platforms: PlatformApi, commons: MediaWikiApi, archive: ArchiveApi,
    pexels: PexelsApi, pixabay: PixabayApi, secrets: Secrets,
): List<PlatformAdapter> = listOf(
    InfoOnlyAdapter(Platform.YOUTUBE, platforms, listOf("youtube.com", "youtu.be", "googlevideo.com", "youtube-nocookie.com"), "https://www.youtube.com/oembed"),
    InfoOnlyAdapter(Platform.INSTAGRAM, platforms, listOf("instagram.com", "cdninstagram.com", "instagr.am")),
    InfoOnlyAdapter(Platform.TIKTOK, platforms, listOf("tiktok.com", "tiktokcdn.com", "tiktokv.com"), "https://www.tiktok.com/oembed"),
    InfoOnlyAdapter(Platform.FACEBOOK, platforms, listOf("facebook.com", "fb.watch", "fb.com", "fbcdn.net")),
    ImageHostAdapter(Platform.REDDIT, platforms, probe, listOf("reddit.com", "redd.it"), listOf("i.redd.it"), "https://www.reddit.com/oembed"),
    ImageHostAdapter(Platform.PINTEREST, platforms, probe, listOf("pinterest.com", "pin.it"), listOf("i.pinimg.com"), "https://www.pinterest.com/oembed.json"),
    TelegramAdapter(probe),
    VimeoAdapter(platforms, secrets),
    XAdapter(platforms, secrets),
    CommonsAdapter(commons),
    ArchiveAdapter(archive),
    StockAdapter(Platform.PEXELS, secrets, pexels, pixabay),
    StockAdapter(Platform.PIXABAY, secrets, pexels, pixabay),
    WebAdapter(probe),
)
