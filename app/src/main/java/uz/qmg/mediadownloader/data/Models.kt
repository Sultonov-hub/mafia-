package uz.qmg.mediadownloader.data

import kotlinx.serialization.Serializable

@Serializable
enum class MediaKind(val label: String) { IMAGE("Rasm"), VIDEO("Video") }

/** Sifat uzun tomonidagi piksellar soni bo'yicha aniqlanadi. */
enum class Quality(val label: String, val minEdge: Int) {
    ANY("Barchasi", 0), HD("HD", 1280), FULL_HD("Full HD", 1920), UHD("4K", 3840);

    companion object {
        fun of(edge: Int): Quality = entries.last { edge >= it.minEdge }
    }
}

@Serializable
data class Variant(
    val label: String,
    val url: String,
    val mime: String? = null,
    val width: Int = 0,
    val height: Int = 0,
    val sizeBytes: Long = 0,
) {
    val longEdge: Int get() = maxOf(width, height)
}

@Serializable
data class MediaItem(
    val id: String,
    val kind: MediaKind,
    val title: String,
    val thumbUrl: String?,
    val pageUrl: String,
    val source: String,
    val author: String? = null,
    val license: String? = null,
    val licenseUrl: String? = null,
    /** Eng yuqori sifatdan boshlab tartiblangan. */
    val variants: List<Variant>,
    val durationSec: Int = 0,
) {
    val bestEdge: Int get() = variants.maxOfOrNull { it.longEdge } ?: 0
}
