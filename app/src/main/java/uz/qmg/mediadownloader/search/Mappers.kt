package uz.qmg.mediadownloader.search

import kotlin.math.roundToInt
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import uz.qmg.mediadownloader.data.MediaItem
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.data.Variant
import uz.qmg.mediadownloader.net.OpenverseImage
import uz.qmg.mediadownloader.net.PexelsPhoto
import uz.qmg.mediadownloader.net.PexelsVideo
import uz.qmg.mediadownloader.net.PixabayImage
import uz.qmg.mediadownloader.net.PixabayVideo
import uz.qmg.mediadownloader.net.WikiMeta
import uz.qmg.mediadownloader.net.WikiPage

/** API javoblarini yagona [MediaItem] ko'rinishiga keltiradi. */
object Mappers {
    private val downloadableImages = setOf("image/jpeg", "image/png", "image/gif", "image/webp")

    fun plain(html: String): String = html.replace(Regex("<[^>]*>"), "")
        .replace("&amp;", "&").replace("&quot;", "\"").replace("&#039;", "'").replace("&nbsp;", " ")
        .replace(Regex("\\s+"), " ").trim()

    private fun JsonElement?.text(): String? = (this as? JsonPrimitive)?.contentOrNull?.let(::plain)?.ifEmpty { null }
    private fun Map<String, WikiMeta>.text(name: String) = get(name)?.value.text()

    fun wiki(page: WikiPage): MediaItem? {
        val info = page.videoinfo.firstOrNull() ?: page.imageinfo.firstOrNull() ?: return null
        val isVideo = info.mime.startsWith("video/") || (info.mime == "application/ogg" && info.width > 0)
        if (!isVideo && info.mime !in downloadableImages) return null
        val original = Variant("Asl nusxa", info.url, info.mime, info.width, info.height, info.size)
        val variants = if (isVideo) {
            // "480p.vp9.webm" kabi tayyor variantlar; original ham ro'yxatda qoladi
            listOf(original) + info.derivatives
                .filter { it.transcodekey != null && it.type.startsWith("video/") && it.width > 0 && it.src.startsWith("https://") }
                .map { Variant(it.transcodekey!!.substringBefore('.'), it.src, it.type.substringBefore(';'), it.width.roundToInt(), it.height.roundToInt()) }
                .distinctBy { it.label }
        } else {
            // Wikimedia tayyorlab beradigan standart o'lchamlar: og'ir asl nusxa o'rniga yengilroq variant
            val thumb = info.thumburl?.substringBefore('?')?.takeIf { it.contains("/thumb/") && it.contains("/500px-") }
            listOf(original) + listOf("Full HD" to 1920, "HD" to 1280).filter { thumb != null && info.width > it.second }.map { (label, width) ->
                Variant(label, thumb!!.replace("/500px-", "/${width}px-"), null, width, (info.height.toDouble() * width / info.width).roundToInt())
            }
        }
        return MediaItem(
            id = "commons:${page.pageid}",
            kind = if (isVideo) MediaKind.VIDEO else MediaKind.IMAGE,
            title = page.title.substringAfter(':').substringBeforeLast('.').replace('_', ' '),
            thumbUrl = info.thumburl ?: info.url.takeIf { !isVideo },
            pageUrl = info.descriptionurl,
            source = "Wikimedia Commons",
            author = info.extmetadata.text("Artist"),
            license = info.extmetadata.text("LicenseShortName"),
            licenseUrl = info.extmetadata.text("LicenseUrl"),
            variants = variants.sortedByDescending { it.longEdge },
            durationSec = info.duration.roundToInt(),
        )
    }

    fun pexels(photo: PexelsPhoto): MediaItem? {
        val original = photo.src["original"] ?: return null
        val longEdge = maxOf(photo.width, photo.height)
        val scaled = listOf("Full HD" to 1920, "HD" to 1280).filter { longEdge > it.second }.map { (label, edge) ->
            val ratio = edge.toDouble() / longEdge
            val width = (photo.width * ratio).roundToInt()
            Variant(label, "$original?auto=compress&cs=tinysrgb&w=$width", "image/jpeg", width, (photo.height * ratio).roundToInt())
        }
        return MediaItem(
            id = "pexels:p${photo.id}", kind = MediaKind.IMAGE, title = photo.alt.ifBlank { "Pexels rasmi" },
            thumbUrl = photo.src["medium"], pageUrl = photo.url, source = "Pexels", author = photo.photographer,
            license = "Pexels License", licenseUrl = "https://www.pexels.com/license/",
            variants = listOf(Variant("Asl nusxa", original, null, photo.width, photo.height)) + scaled,
        )
    }

    fun pexels(video: PexelsVideo): MediaItem? {
        val variants = video.files.filter { it.type == "video/mp4" && it.width > 0 && it.link.isNotEmpty() }
            .sortedByDescending { maxOf(it.width, it.height) }
            .distinctBy { it.width to it.height }
            .map { Variant("${minOf(it.width, it.height)}p", it.link, it.type, it.width, it.height, it.size) }
        if (variants.isEmpty()) return null
        return MediaItem(
            id = "pexels:v${video.id}", kind = MediaKind.VIDEO,
            title = video.url.trimEnd('/').substringAfterLast('/').substringBeforeLast('-').replace('-', ' ')
                .replaceFirstChar { it.uppercase() }.ifBlank { "Pexels videosi" },
            thumbUrl = video.image, pageUrl = video.url, source = "Pexels", author = video.user?.name,
            license = "Pexels License", licenseUrl = "https://www.pexels.com/license/",
            variants = variants, durationSec = video.duration,
        )
    }

    fun pixabay(image: PixabayImage): MediaItem? {
        if (image.largeImageURL.isEmpty()) return null
        // API eng kattasi 1280 px bo'lgan nusxani beradi; imageWidth esa saytdagi aslining o'lchami, uni va'da qilmaymiz
        val scale = minOf(1.0, 1280.0 / maxOf(image.imageWidth, image.imageHeight, 1))
        return MediaItem(
            id = "pixabay:p${image.id}", kind = MediaKind.IMAGE, title = image.tags.ifBlank { "Pixabay rasmi" },
            thumbUrl = image.webformatURL.ifEmpty { image.previewURL }, pageUrl = image.pageURL, source = "Pixabay", author = image.user,
            license = "Pixabay Content License", licenseUrl = "https://pixabay.com/service/license-summary/",
            variants = listOf(
                Variant("Katta", image.largeImageURL, null, (image.imageWidth * scale).roundToInt(), (image.imageHeight * scale).roundToInt()),
                Variant("O‘rta", image.webformatURL, null, image.webformatWidth, image.webformatHeight),
            ).filter { it.url.isNotEmpty() },
        )
    }

    fun pixabay(video: PixabayVideo): MediaItem? {
        val variants = video.videos.values.filter { it.url.isNotEmpty() && it.width > 0 }
            .sortedByDescending { maxOf(it.width, it.height) }
            .distinctBy { it.width to it.height }
            .map { Variant("${minOf(it.width, it.height)}p", it.url, "video/mp4", it.width, it.height, it.size) }
        if (variants.isEmpty()) return null
        return MediaItem(
            id = "pixabay:v${video.id}", kind = MediaKind.VIDEO, title = video.tags.ifBlank { "Pixabay videosi" },
            thumbUrl = video.videos.values.firstNotNullOfOrNull { it.thumbnail }, pageUrl = video.pageURL, source = "Pixabay", author = video.user,
            license = "Pixabay Content License", licenseUrl = "https://pixabay.com/service/license-summary/",
            variants = variants, durationSec = video.duration,
        )
    }

    fun openverse(image: OpenverseImage): MediaItem? {
        val url = image.url?.takeIf { it.startsWith("https://") } ?: return null
        if (image.filetype == "svg" || url.endsWith(".svg", ignoreCase = true)) return null
        val license = image.license?.uppercase()
        return MediaItem(
            id = "openverse:${image.id}", kind = MediaKind.IMAGE, title = image.title?.ifBlank { null } ?: "Openverse rasmi",
            thumbUrl = image.thumbnail ?: url, pageUrl = image.page ?: url, source = "Openverse", author = image.creator,
            license = when (license) {
                null -> null
                "CC0", "PDM" -> license
                else -> "CC $license ${image.licenseVersion.orEmpty()}".trim()
            },
            licenseUrl = image.licenseUrl,
            variants = listOf(Variant("Asl nusxa", url, null, image.width ?: 0, image.height ?: 0, image.filesize ?: 0)),
        )
    }
}
