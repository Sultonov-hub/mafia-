package uz.qmg.mediadownloader.net

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import retrofit2.http.Url

// ---------- MediaWiki (Wikimedia Commons, Vikipediya) ----------

interface MediaWikiApi {
    @GET("w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6")
    suspend fun searchImages(
        @Query("gsrsearch") query: String,
        @Query("gsrlimit") limit: Int,
        @Query("gsroffset") offset: Int,
        @Query("prop") prop: String = "imageinfo",
        @Query("iiprop") info: String = "url|size|mime|extmetadata",
        @Query("iiurlwidth") thumb: Int = 500,
    ): WikiResponse

    @GET("w/api.php?action=query&format=json&formatversion=2&generator=search&gsrnamespace=6")
    suspend fun searchVideos(
        @Query("gsrsearch") query: String,
        @Query("gsrlimit") limit: Int,
        @Query("gsroffset") offset: Int,
        @Query("prop") prop: String = "videoinfo",
        @Query("viprop") info: String = "url|size|mime|extmetadata|derivatives",
        @Query("viurlwidth") thumb: Int = 500,
    ): WikiResponse

    @GET("w/api.php?action=query&format=json&formatversion=2&redirects=1")
    suspend fun file(
        @Query("titles") title: String,
        @Query("prop") prop: String = "videoinfo",
        @Query("viprop") info: String = "url|size|mime|extmetadata|derivatives",
        @Query("viurlwidth") thumb: Int = 500,
    ): WikiResponse

    /** O'zbekcha maqola nomidan inglizcha nomini topadi. */
    @GET("w/api.php?action=query&format=json&formatversion=2&generator=search&gsrlimit=1&prop=langlinks&lllang=en")
    suspend fun englishTitle(@Query("gsrsearch") query: String): WikiResponse
}

@Serializable data class WikiResponse(val query: WikiQuery? = null, val error: WikiError? = null)
@Serializable data class WikiError(val code: String = "", val info: String = "")
@Serializable data class WikiQuery(val pages: List<WikiPage> = emptyList())

@Serializable
data class WikiPage(
    val pageid: Long = 0,
    val title: String = "",
    val index: Int = 0,
    val missing: Boolean = false,
    val imageinfo: List<WikiInfo> = emptyList(),
    val videoinfo: List<WikiInfo> = emptyList(),
    val langlinks: List<WikiLang> = emptyList(),
)

@Serializable data class WikiLang(val lang: String = "", val title: String = "")

@Serializable
data class WikiInfo(
    val url: String = "",
    val descriptionurl: String = "",
    val thumburl: String? = null,
    val width: Int = 0,
    val height: Int = 0,
    val size: Long = 0,
    val duration: Double = 0.0,
    val mime: String = "",
    val extmetadata: Map<String, WikiMeta> = emptyMap(),
    val derivatives: List<WikiDerivative> = emptyList(),
)

@Serializable data class WikiMeta(val value: JsonElement? = null)

@Serializable
data class WikiDerivative(
    val src: String = "",
    val type: String = "",
    val width: Double = 0.0,
    val height: Double = 0.0,
    val transcodekey: String? = null,
)

// ---------- Pexels ----------

interface PexelsApi {
    @GET("v1/search")
    suspend fun photos(@Header("Authorization") key: String, @Query("query") q: String, @Query("page") page: Int, @Query("per_page") size: Int = 24): PexelsPhotos

    @GET("v1/videos/search")
    suspend fun videos(@Header("Authorization") key: String, @Query("query") q: String, @Query("page") page: Int, @Query("per_page") size: Int = 16): PexelsVideos

    @GET("v1/photos/{id}")
    suspend fun photo(@Header("Authorization") key: String, @Path("id") id: Long): PexelsPhoto

    @GET("v1/videos/videos/{id}")
    suspend fun video(@Header("Authorization") key: String, @Path("id") id: Long): PexelsVideo
}

@Serializable data class PexelsPhotos(val photos: List<PexelsPhoto> = emptyList())

@Serializable
data class PexelsPhoto(
    val id: Long, val width: Int = 0, val height: Int = 0, val url: String = "", val photographer: String = "", val alt: String = "",
    val src: Map<String, String> = emptyMap(),
)

@Serializable data class PexelsVideos(val videos: List<PexelsVideo> = emptyList())

@Serializable
data class PexelsVideo(
    val id: Long, val url: String = "", val image: String? = null, val duration: Int = 0, val user: PexelsUser? = null,
    @SerialName("video_files") val files: List<PexelsFile> = emptyList(),
)

@Serializable data class PexelsUser(val name: String = "")

@Serializable
data class PexelsFile(
    val quality: String? = null, @SerialName("file_type") val type: String = "", val width: Int = 0, val height: Int = 0,
    val link: String = "", val size: Long = 0,
)

// ---------- Pixabay ----------

interface PixabayApi {
    @GET("api/?safesearch=true")
    suspend fun images(@Query("key") key: String, @Query("q") q: String?, @Query("page") page: Int = 1, @Query("per_page") size: Int = 24, @Query("id") id: Long? = null): PixabayImages

    @GET("api/videos/?safesearch=true")
    suspend fun videos(@Query("key") key: String, @Query("q") q: String?, @Query("page") page: Int = 1, @Query("per_page") size: Int = 16, @Query("id") id: Long? = null): PixabayVideos
}

@Serializable data class PixabayImages(val hits: List<PixabayImage> = emptyList())

@Serializable
data class PixabayImage(
    val id: Long, val pageURL: String = "", val tags: String = "", val user: String = "",
    val previewURL: String? = null, val webformatURL: String = "", val webformatWidth: Int = 0, val webformatHeight: Int = 0,
    val largeImageURL: String = "", val imageWidth: Int = 0, val imageHeight: Int = 0,
)

@Serializable data class PixabayVideos(val hits: List<PixabayVideo> = emptyList())

@Serializable
data class PixabayVideo(
    val id: Long, val pageURL: String = "", val tags: String = "", val user: String = "", val duration: Int = 0,
    val videos: Map<String, PixabayFile> = emptyMap(),
)

@Serializable
data class PixabayFile(val url: String = "", val width: Int = 0, val height: Int = 0, val size: Long = 0, val thumbnail: String? = null)

// ---------- Openverse (Creative Commons katalogi) ----------

interface OpenverseApi {
    @GET("v1/images/")
    suspend fun images(@Query("q") q: String, @Query("page") page: Int, @Query("page_size") size: Int = 20, @Query("mature") mature: Boolean = false): OpenverseResponse
}

@Serializable data class OpenverseResponse(val results: List<OpenverseImage> = emptyList())

@Serializable
data class OpenverseImage(
    val id: String, val title: String? = null, val url: String? = null, val thumbnail: String? = null, val creator: String? = null,
    val license: String? = null, @SerialName("license_version") val licenseVersion: String? = null,
    @SerialName("license_url") val licenseUrl: String? = null, @SerialName("foreign_landing_url") val page: String? = null,
    val width: Int? = null, val height: Int? = null, val filetype: String? = null, val filesize: Long? = null, val source: String? = null,
)

// ---------- Internet Archive ----------

interface ArchiveApi {
    @GET("metadata/{id}")
    suspend fun item(@Path("id") id: String): ArchiveItem
}

@Serializable
data class ArchiveItem(
    val metadata: Map<String, JsonElement> = emptyMap(),
    val files: List<ArchiveFile> = emptyList(),
    @SerialName("is_dark") val dark: Boolean = false,
)

@Serializable
data class ArchiveFile(
    val name: String = "", val format: String = "", val size: String? = null, val width: String? = null, val height: String? = null,
    val source: String = "", val private: String? = null,
)

// ---------- Platformalar: oEmbed va rasmiy API ----------

interface PlatformApi {
    @GET
    suspend fun oembed(@Url endpoint: String, @Query("url") url: String, @Query("format") format: String = "json"): OEmbed

    @GET("https://api.vimeo.com/videos/{id}?fields=name,link,user.name,pictures.base_link,duration,download")
    suspend fun vimeo(@Header("Authorization") bearer: String, @Path("id") id: String): VimeoVideo

    @GET("https://api.x.com/2/tweets/{id}?expansions=attachments.media_keys,author_id&user.fields=username&media.fields=type,url,preview_image_url,variants,width,height,duration_ms")
    suspend fun tweet(@Header("Authorization") bearer: String, @Path("id") id: String): TweetResponse
}

@Serializable
data class OEmbed(
    val title: String? = null,
    @SerialName("author_name") val author: String? = null,
    @SerialName("thumbnail_url") val thumbnail: String? = null,
)

@Serializable
data class VimeoVideo(
    val name: String = "", val link: String = "", val duration: Int = 0, val user: PexelsUser? = null, val pictures: VimeoPictures? = null,
    val download: List<VimeoFile> = emptyList(),
)

@Serializable data class VimeoPictures(@SerialName("base_link") val baseLink: String? = null)

@Serializable
data class VimeoFile(val quality: String = "", val type: String = "", val width: Int = 0, val height: Int = 0, val link: String = "", val size: Long = 0)

@Serializable data class TweetResponse(val data: Tweet? = null, val includes: TweetIncludes? = null)
@Serializable data class Tweet(val id: String = "", val text: String = "")
@Serializable data class TweetIncludes(val media: List<TweetMedia> = emptyList(), val users: List<TweetUser> = emptyList())
@Serializable data class TweetUser(val username: String = "")

@Serializable
data class TweetMedia(
    @SerialName("media_key") val key: String = "", val type: String = "", val url: String? = null,
    @SerialName("preview_image_url") val preview: String? = null, val width: Int = 0, val height: Int = 0,
    @SerialName("duration_ms") val durationMs: Int = 0, val variants: List<TweetVariant> = emptyList(),
)

@Serializable
data class TweetVariant(@SerialName("bit_rate") val bitRate: Long = 0, @SerialName("content_type") val type: String = "", val url: String = "")

// ---------- Gemini (ixtiyoriy) ----------

interface GeminiApi {
    @POST("v1beta/models/gemini-flash-latest:generateContent")
    suspend fun generate(@Header("x-goog-api-key") key: String, @Body body: GeminiRequest): GeminiResponse
}

@Serializable data class GeminiRequest(val contents: List<GeminiContent>, val generationConfig: GeminiConfig)
@Serializable data class GeminiConfig(val responseMimeType: String)
@Serializable data class GeminiContent(val parts: List<GeminiPart> = emptyList())
@Serializable data class GeminiPart(val text: String = "")
@Serializable data class GeminiResponse(val candidates: List<GeminiCandidate> = emptyList())
@Serializable data class GeminiCandidate(val content: GeminiContent? = null)
