package uz.qmg.mediadownloader.security

import java.io.IOException
import java.net.InetAddress
import java.net.UnknownHostException
import okhttp3.Dns
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.Response

class UnsafeUrlException(message: String) : IOException(message)

/** Shubhali manzillarni to'sadi: faqat HTTPS, ichki tarmoq va parolli havolalar taqiqlangan. */
object UrlGuard {
    private val blockedExtensions = setOf(
        "apk", "apks", "xapk", "aab", "exe", "msi", "bat", "cmd", "scr", "ps1", "vbs", "js", "jar", "dex", "so", "sh", "dmg", "iso",
        "zip", "rar", "7z",
    )

    /** Matndan birinchi havolani ajratib oladi ("Ulashish" matnlarida izoh ham bo'ladi). */
    fun extract(text: String): String? {
        val trimmed = text.trim()
        Regex("https?://[^\\s<>\"]+", RegexOption.IGNORE_CASE).find(trimmed)?.let { return it.value.trimEnd('.', ',', ')', ';', '!') }
        return if (Regex("^[\\w-]+(\\.[\\w-]+)+(/\\S*)?$").matches(trimmed)) "https://$trimmed" else null
    }

    fun parse(text: String): HttpUrl {
        val raw = extract(text) ?: throw UnsafeUrlException("Bu matnda havola topilmadi")
        val url = raw.toHttpUrlOrNull() ?: throw UnsafeUrlException("Havola noto‘g‘ri yozilgan")
        val secure = if (url.isHttps) url else url.newBuilder().scheme("https").port(if (url.port == 80) 443 else url.port).build()
        check(secure)
        return secure
    }

    fun check(url: HttpUrl) {
        if (!url.isHttps) throw UnsafeUrlException("Himoyalanmagan (http) manzil to‘sildi")
        if (url.username.isNotEmpty() || url.password.isNotEmpty()) throw UnsafeUrlException("Ichida login bor havola to‘sildi")
        val host = url.host
        if (!host.contains('.') && !host.contains(':') || host.endsWith(".local") || host.endsWith(".localhost") || host.endsWith(".internal")) {
            throw UnsafeUrlException("Ichki tarmoq manzili to‘sildi")
        }
        if (isIpLiteral(host) && isPrivate(InetAddress.getByName(host))) throw UnsafeUrlException("Ichki tarmoq manzili to‘sildi")
        val extension = url.pathSegments.lastOrNull().orEmpty().substringAfterLast('.', "").lowercase()
        if (extension in blockedExtensions) throw UnsafeUrlException("«.$extension» media fayl emas, yuklash to‘sildi")
    }

    private fun isIpLiteral(host: String) = host.contains(':') || Regex("^\\d{1,3}(\\.\\d{1,3}){3}$").matches(host)

    fun isPrivate(address: InetAddress): Boolean =
        address.isLoopbackAddress || address.isAnyLocalAddress || address.isSiteLocalAddress ||
            address.isLinkLocalAddress || address.isMulticastAddress ||
            (address.address.size == 16 && (address.address[0].toInt() and 0xFE) == 0xFC)

    /** Har bir qayta yo'naltirishda manzilni yana tekshiradi. */
    val interceptor = Interceptor { chain: Interceptor.Chain ->
        check(chain.request().url)
        val response: Response = chain.proceed(chain.request())
        response
    }

    val dns = object : Dns {
        override fun lookup(hostname: String): List<InetAddress> {
            val safe = Dns.SYSTEM.lookup(hostname).filterNot(::isPrivate)
            if (safe.isEmpty()) throw UnknownHostException("Ichki tarmoq manzili to‘sildi: $hostname")
            return safe
        }
    }
}
