package uz.qmgempire.esimda.core

/** Fayl yo'lidan uning qayerdan kelganini aniqlash. */
object Places {
    private val recycle = Regex("""(^|/)(\.?trash(bin)?|\.trashed|\.?recycle(\.?bin|r)?|\$?recycle\.bin|\.?globaltrash|\.?recently[ _-]?deleted|lost\.dir|\.vivorecycle.*|\.coloros.*recycle.*|\.trash-\d+)(/|$)""")
    private val cache = Regex("""(^|/)(\.?cache[sd]?|.*[_.-]cache|imgcache|diskcache|image_manager_disk_cache|picasso-cache|glide)(/|$)""")

    fun classify(path: String): Origin? {
        val p = path.lowercase()
        val name = p.substringAfterLast('/')
        val dir = p.substringBeforeLast('/', "")
        return when {
            name.startsWith(".trashed-") -> Origin.TRASH
            recycle.containsMatchIn(dir) -> Origin.RECYCLE
            "/.thumbnails" in dir || "/thumbnails" in dir || "/.thumbs" in dir || "thumbnailfile" in dir -> Origin.THUMBNAIL
            cache.containsMatchIn(dir) -> Origin.CACHE
            name.startsWith(".") || "/." in dir -> Origin.HIDDEN
            else -> null
        }
    }

    /** Ichida ko'plab kichik rasmlar saqlanadigan kesh konteynerlari. */
    fun isContainer(path: String): Boolean {
        val n = path.substringAfterLast('/').lowercase()
        return n.startsWith(".thumbdata") || n.startsWith("thumbdata") || n.startsWith("imgcache") || Regex("""thumbs?\.(db|dat|bin)|.*\.(thumbs?|imgcache)""").matches(n)
    }

    /** Boshqalarning vaqtinchalik statuslari: foydalanuvchining o'z xotirasi emas. */
    fun isForeign(path: String) = "/.statuses" in path.lowercase()

    private val cameraName = Regex("""^(img|vid|mvimg|pxl|dsc|pano|burst|cam|video|photo)?[_-]?(19|20)\d{6}[_-]?\d{6}.*""")

    /** Kamera papkasi yoki kamera qo'yadigan nom: IMG_20240512_101500.jpg, VID_..., 20240512_101500.mp4 */
    fun isCamera(path: String): Boolean {
        val name = cleanName(path.substringAfterLast('/')).lowercase()
        return "/dcim/camera/" in path.lowercase() || cameraName.matches(name)
    }

    /** Nusxa ko'chirilganda fayl sanasi yangilanib ketadi, nomidagi sana esa haqiqiyligicha qoladi. */
    fun dateInName(path: String, zone: java.time.ZoneId = java.time.ZoneId.systemDefault()): Long? {
        val m = Regex("""(?<!\d)((?:19|20)\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?([0-2]\d|3[01])(?:[-_ .T](?:at[ ])?([01]\d|2[0-3])[-_.:]?([0-5]\d)[-_.:]?([0-5]\d))?(?!\d{3})""").find(cleanName(path.substringAfterLast('/'))) ?: return null
        val g = m.groupValues
        return runCatching { java.time.LocalDateTime.of(g[1].toInt(), g[2].toInt(), g[3].toInt(), g[4].toIntOrNull() ?: 12, g[5].toIntOrNull() ?: 0, g[6].toIntOrNull() ?: 0).atZone(zone).toInstant().toEpochMilli() }
            .getOrNull()?.takeIf { it in 946_684_800_000..System.currentTimeMillis() + 86_400_000 }
    }

    fun app(path: String): String? {
        val p = path.lowercase()
        return when {
            "whatsapp" in p -> "WhatsApp"
            "telegram" in p -> "Telegram"
            "instagram" in p -> "Instagram"
            isCamera(path) -> CAMERA
            else -> null
        }
    }

    const val CAMERA = "Kamera"

    /** .trashed-1700000000-IMG.jpg -> IMG.jpg */
    fun cleanName(name: String) = Regex("""^\.(?:trashed|pending)-\d+-(.+)$""").find(name)?.groupValues?.get(1) ?: name
}
