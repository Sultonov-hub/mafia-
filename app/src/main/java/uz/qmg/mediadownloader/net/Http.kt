package uz.qmg.mediadownloader.net

import java.io.IOException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resumeWithException
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.serialization.json.Json
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Response
import retrofit2.HttpException
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import uz.qmg.mediadownloader.security.UnsafeUrlException
import uz.qmg.mediadownloader.security.UrlGuard

/** Xizmat vaqtincha band: xabari foydalanuvchiga ko'rsatiladi. */
class SourceBusyException(message: String) : IOException(message)

object Http {
    const val USER_AGENT = "QMGMediaDownloader/1.0 (Android; https://github.com/Sultonov-hub/mafia-)"

    val json = Json { ignoreUnknownKeys = true; coerceInputValues = true; explicitNulls = false }

    /** Umumiy sozlamalar; himoya qatlami [secure] da qo'shiladi. */
    fun base(): OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(20, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .addInterceptor { chain ->
            val request = chain.request()
            chain.proceed(if (request.header("User-Agent") == null) request.newBuilder().header("User-Agent", USER_AGENT).build() else request)
        }
        .build()

    fun secure(): OkHttpClient = base().newBuilder()
        .followSslRedirects(false)
        .dns(UrlGuard.dns)
        .addInterceptor(UrlGuard.interceptor)
        .addNetworkInterceptor(UrlGuard.interceptor)
        .build()

    inline fun <reified T> api(client: OkHttpClient, baseUrl: String): T = Retrofit.Builder()
        .baseUrl(baseUrl)
        .client(client)
        .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
        .build()
        .create(T::class.java)

    /** Texnik xatoni foydalanuvchi tushunadigan gapga aylantiradi. */
    fun explain(error: Throwable): String = when (error) {
        is UnsafeUrlException -> error.message ?: "Havola xavfsiz emas"
        is SourceBusyException -> error.message ?: "Manba hozir band"
        is HttpException -> explainCode(error.code())
        is UnknownHostException -> "Sayt topilmadi yoki internet yo‘q"
        is SocketTimeoutException -> "Sayt javob bermayapti, birozdan keyin urinib ko‘ring"
        is IOException -> "Aloqa uzildi, qayta urinib ko‘ring"
        else -> "Kutilmagan xato: ${error.javaClass.simpleName}"
    }

    fun explainCode(code: Int): String = when (code) {
        400 -> "Sayt so‘rovni qabul qilmadi (400)"
        401, 403 -> "Ruxsat yo‘q: kontent yopiq yoki kalit noto‘g‘ri ($code)"
        404, 410 -> "Fayl topilmadi yoki o‘chirilgan ($code)"
        429 -> "So‘rovlar limiti tugadi, keyinroq urinib ko‘ring (429)"
        in 500..599 -> "Sayt serverida nosozlik ($code)"
        else -> "Sayt xato qaytardi ($code)"
    }
}

@OptIn(ExperimentalCoroutinesApi::class)
suspend fun Call.await(): Response = suspendCancellableCoroutine { continuation ->
    continuation.invokeOnCancellation { cancel() }
    enqueue(object : Callback {
        override fun onFailure(call: Call, e: IOException) {
            if (continuation.isActive) continuation.resumeWithException(e)
        }

        override fun onResponse(call: Call, response: Response) {
            continuation.resume(response) { _, value, _ -> value.close() }
        }
    })
}
