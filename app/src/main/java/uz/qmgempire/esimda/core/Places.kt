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
            "/.thumbnails" in dir || "/thumbnails" in dir || "/.thumbs" in dir -> Origin.THUMBNAIL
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

    fun app(path: String): String? {
        val p = path.lowercase()
        return when {
            "whatsapp" in p -> "WhatsApp"
            "telegram" in p -> "Telegram"
            "instagram" in p -> "Instagram"
            else -> null
        }
    }

    /** .trashed-1700000000-IMG.jpg -> IMG.jpg */
    fun cleanName(name: String) = Regex("""^\.(?:trashed|pending)-\d+-(.+)$""").find(name)?.groupValues?.get(1) ?: name
}
