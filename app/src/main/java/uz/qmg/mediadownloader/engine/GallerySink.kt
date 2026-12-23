package uz.qmg.mediadownloader.engine

import android.content.ContentResolver
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import java.io.File
import java.io.IOException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import uz.qmg.mediadownloader.data.MediaKind
import uz.qmg.mediadownloader.security.FileInspector

/** MediaStore orqali Pictures/QMG va Movies/QMG papkalariga saqlaydi. */
class GallerySink(context: Context) : MediaSink {
    private val resolver: ContentResolver = context.contentResolver

    private fun root(kind: MediaKind) = if (kind == MediaKind.IMAGE) Environment.DIRECTORY_PICTURES else Environment.DIRECTORY_MOVIES
    private fun path(kind: MediaKind, folder: String) = "${root(kind)}/QMG" + if (folder.isEmpty()) "" else "/$folder"

    override suspend fun publish(file: File, name: String, detected: FileInspector.Detected, folder: String): String =
        if (Build.VERSION.SDK_INT >= 29) publishScoped(file, name, detected, folder) else publishLegacy(file, name, detected, folder)

    private suspend fun publishScoped(file: File, name: String, detected: FileInspector.Detected, folder: String): String {
        val collection = if (detected.kind == MediaKind.IMAGE) MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        else MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
        val uri = resolver.insert(
            collection,
            ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, detected.mime)
                put(MediaStore.MediaColumns.RELATIVE_PATH, path(detected.kind, folder))
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            },
        ) ?: throw IOException("Galereyaga yozib bo‘lmadi")
        try {
            (resolver.openOutputStream(uri) ?: throw IOException("Galereyaga yozib bo‘lmadi")).use { copy(file, it) }
            resolver.update(uri, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
        } catch (e: Throwable) {
            resolver.delete(uri, null, null)
            throw e
        }
        return uri.toString()
    }

    @Suppress("DEPRECATION")
    private suspend fun publishLegacy(file: File, name: String, detected: FileInspector.Detected, folder: String): String {
        val dir = File(Environment.getExternalStorageDirectory(), path(detected.kind, folder))
        if (!dir.isDirectory && !dir.mkdirs()) throw PermanentFailure("Xotiraga yozish ruxsati berilmagan")
        val target = File(dir, name)
        try {
            target.outputStream().use { copy(file, it) }
        } catch (e: Throwable) {
            target.delete()
            throw e
        }
        val collection = if (detected.kind == MediaKind.IMAGE) MediaStore.Images.Media.EXTERNAL_CONTENT_URI else MediaStore.Video.Media.EXTERNAL_CONTENT_URI
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DATA, target.path)
            put(MediaStore.MediaColumns.DISPLAY_NAME, name)
            put(MediaStore.MediaColumns.MIME_TYPE, detected.mime)
            put(MediaStore.MediaColumns.SIZE, target.length())
        }
        val inserted = resolver.insert(collection, values)
        if (inserted != null) return inserted.toString()
        // Skaner bizdan oldin qo'shib qo'ygan bo'lishi mumkin
        resolver.query(collection, arrayOf(MediaStore.MediaColumns._ID), "${MediaStore.MediaColumns.DATA} = ?", arrayOf(target.path), null)?.use {
            if (it.moveToFirst()) return ContentUris.withAppendedId(collection, it.getLong(0)).toString()
        }
        target.delete()
        throw IOException("Galereyaga yozib bo‘lmadi")
    }

    private suspend fun copy(from: File, to: java.io.OutputStream) = from.inputStream().use { input ->
        val buffer = ByteArray(256 * 1024)
        while (true) {
            currentCoroutineContext().ensureActive()
            val n = input.read(buffer)
            if (n < 0) break
            to.write(buffer, 0, n)
        }
    }

    fun exists(uri: String): Boolean = runCatching { resolver.openAssetFileDescriptor(Uri.parse(uri), "r")?.use { true } }.getOrNull() == true

    fun delete(uri: String): Boolean = runCatching { resolver.delete(Uri.parse(uri), null, null) > 0 }.getOrDefault(false) || !exists(uri)

    /** Android 10+ da fayl galereyada ham yangi papkaga ko'chadi; eskiroqlarda papka faqat ilova ichida o'zgaradi. */
    fun move(uri: String, kind: MediaKind, folder: String): Boolean {
        if (Build.VERSION.SDK_INT < 29) return true
        return runCatching {
            resolver.update(Uri.parse(uri), ContentValues().apply { put(MediaStore.MediaColumns.RELATIVE_PATH, path(kind, folder)) }, null, null) > 0
        }.getOrDefault(false)
    }
}
