package uz.qmgempire.esimda.scan

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Environment
import android.os.StatFs
import android.provider.DocumentsContract
import android.provider.MediaStore
import java.io.InputStream
import java.io.OutputStream
import uz.qmgempire.esimda.core.Kind
import uz.qmgempire.esimda.core.Status
import uz.qmgempire.esimda.core.t
import uz.qmgempire.esimda.data.Found
import uz.qmgempire.esimda.data.Recovered
import uz.qmgempire.esimda.data.Scheme

/** Topilgan faylning nusxasini yangi joyga yozadi. Manbaga hech qachon yozilmaydi. */
class Saver(private val ctx: Context, private val opener: Opener) {
    companion object {
        fun folder(kind: Kind) = when (kind) {
            Kind.IMAGE -> "Pictures/ESIMDA"
            Kind.VIDEO -> "Movies/ESIMDA"
            Kind.AUDIO -> "Music/ESIMDA"
            else -> "Download/ESIMDA"
        }

        fun free(): Long = StatFs(Environment.getExternalStorageDirectory().path).availableBytes
    }

    fun save(f: Found, batch: Long, dest: String?): Recovered {
        val mime = f.type?.mime ?: "application/octet-stream"
        val row = Recovered(batch = batch, at = System.currentTimeMillis(), name = f.name, kind = f.kind, mime = mime, size = f.size, uri = null, origin = f.origin, status = f.status)
        return runCatching {
            val (uri, n) = opener.stream(f).use { write(it, f.name, mime, f.kind, f.date, dest) }
            // Oddiy fayl va konteyner bo'lagida hajm aniq ma'lum: kam yozilgan bo'lsa yashirmaymiz
            if ((f.scheme == Scheme.FILE || f.region) && n < f.size) row.copy(uri = uri.toString(), size = n, status = Status.PARTIAL) else row.copy(uri = uri.toString(), size = n)
        }.getOrElse { row.copy(error = it.message ?: t("Faylni o‘qib bo‘lmadi")) }
    }

    fun write(input: InputStream, name: String, mime: String, kind: Kind, date: Long, dest: String?): Pair<Uri, Long> {
        val safe = name.replace(Regex("[\\\\/:*?\"<>|\\p{Cntrl}]"), "_").trimStart('.').takeLast(120).ifBlank { "fayl" }
        if (dest != null) {
            val tree = Uri.parse(dest)
            val dir = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
            val doc = DocumentsContract.createDocument(ctx.contentResolver, dir, mime, safe) ?: error(t("Tanlangan papkaga yozib bo‘lmadi"))
            return doc to copy(input, doc)
        }
        val base = when (kind) {
            Kind.IMAGE -> MediaStore.Images.Media.EXTERNAL_CONTENT_URI
            Kind.VIDEO -> MediaStore.Video.Media.EXTERNAL_CONTENT_URI
            Kind.AUDIO -> MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
            else -> MediaStore.Downloads.EXTERNAL_CONTENT_URI
        }
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, safe)
            put(MediaStore.MediaColumns.MIME_TYPE, mime)
            put(MediaStore.MediaColumns.RELATIVE_PATH, folder(kind))
            put(MediaStore.MediaColumns.IS_PENDING, 1)
            if (date > 0 && (kind == Kind.IMAGE || kind == Kind.VIDEO)) put(MediaStore.MediaColumns.DATE_TAKEN, date)
        }
        val uri = ctx.contentResolver.insert(base, values) ?: error(t("Xotiraga yozib bo‘lmadi"))
        val n = copy(input, uri)
        ctx.contentResolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
        return uri to n
    }

    private fun copy(input: InputStream, uri: Uri): Long = try {
        val n = (ctx.contentResolver.openOutputStream(uri) ?: error(t("Xotiraga yozib bo‘lmadi"))).use { out: OutputStream -> input.copyTo(out) }
        if (n == 0L) error(t("Fayl bo‘sh chiqdi"))
        n
    } catch (e: Exception) {
        runCatching { if (DocumentsContract.isDocumentUri(ctx, uri)) DocumentsContract.deleteDocument(ctx.contentResolver, uri) else ctx.contentResolver.delete(uri, null, null) }
        throw e
    }
}
