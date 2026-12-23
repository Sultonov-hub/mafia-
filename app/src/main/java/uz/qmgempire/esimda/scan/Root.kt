package uz.qmgempire.esimda.scan

import java.io.File
import java.io.InputStream
import java.util.concurrent.TimeUnit
import uz.qmgempire.esimda.core.ByteSource

/**
 * Root orqali FAQAT O'QISH. Bu yerdagi buyruqlar ro'yxati yopiq: id, getprop, ls, find, stat, cat,
 * blockdev --getsize64 va dd if=... (of= hech qachon ishlatilmaydi). Messenjerlarning ichki
 * bazalari va sessiyalariga kirilmaydi.
 */
object Root {
    data class Block(val path: String, val size: Long)
    data class Info(val granted: Boolean, val encryption: String, val blocks: List<Block>, val error: String = "")

    fun likely(): Boolean = (System.getenv("PATH").orEmpty().split(':') + listOf("/system/bin", "/system/xbin", "/sbin", "/su/bin", "/debug_ramdisk", "/data/adb/ksu/bin", "/data/adb/ap/bin"))
        .any { runCatching { File(it, "su").exists() }.getOrDefault(false) }

    private fun start(cmd: String): Process = ProcessBuilder("su", "-c", cmd).redirectError(ProcessBuilder.Redirect.to(File("/dev/null"))).start()

    private fun text(cmd: String, seconds: Long = 30): String? = runCatching {
        val p = start(cmd)
        p.outputStream.close()
        val out = p.inputStream.bufferedReader().readText()
        if (p.waitFor(seconds, TimeUnit.SECONDS) && p.exitValue() == 0) out.trim() else null
    }.getOrNull()

    private fun q(path: String): String {
        require('\u0000' !in path && '\n' !in path)
        return "'" + path.replace("'", "'\\''") + "'"
    }

    /** Foydalanuvchi tugmani bosgandagina chaqiriladi: root boshqaruvchisi ruxsat so'raydi. */
    fun probe(): Info {
        val id = text("id", 60) ?: return Info(false, "", emptyList(), "Root ruxsati berilmadi yoki qurilmada root yo‘q.")
        if ("uid=0" !in id) return Info(false, "", emptyList(), "Root ruxsati berilmadi.")
        val state = text("getprop ro.crypto.state").orEmpty()
        val type = text("getprop ro.crypto.type").orEmpty()
        val blocks = text("ls /dev/block/vold").orEmpty().lines().filter { it.startsWith("public:") }.mapNotNull { n ->
            val path = "/dev/block/vold/$n"
            text("blockdev --getsize64 ${q(path)}")?.toLongOrNull()?.takeIf { it > 0 }?.let { Block(path, it) }
        }
        return Info(true, if (state == "encrypted") type.ifBlank { "yoqilgan" } else state, blocks)
    }

    /** Galereya va fayl menejerlari savati/thumbnail papkalari. Messenjer papkalari ataylab yo'q. */
    private val places = listOf(
        "/data/media/0/Android/data/com.sec.android.gallery3d", "/data/media/0/Android/data/com.sec.android.app.myfiles", "/data/media/0/Android/data/com.google.android.apps.photos",
        "/data/media/0/Android/data/com.miui.gallery", "/data/media/0/Android/data/com.android.gallery3d", "/data/media/0/Android/data/com.coloros.gallery3d", "/data/media/0/Android/data/com.huawei.photos",
        "/data/data/com.sec.android.gallery3d/cache", "/data/data/com.google.android.apps.photos/cache", "/data/data/com.miui.gallery/cache",
    )

    data class Item(val path: String, val size: Long, val time: Long)

    fun galleryFiles(): List<Item> = places.flatMap { dir ->
        text("find ${q(dir)} -type f -size +2 -exec stat -c '%s|%Y|%n' {} +", 120).orEmpty().lines().mapNotNull { l ->
            val p = l.split('|', limit = 3)
            if (p.size == 3) Item(p[2], p[0].toLongOrNull() ?: 0, (p[1].toLongOrNull() ?: 0) * 1000) else null
        }
    }

    fun size(path: String): Long = if (path.startsWith("/dev/block/")) text("blockdev --getsize64 ${q(path)}")?.toLongOrNull() ?: 0 else text("stat -c %s ${q(path)}")?.toLongOrNull() ?: 0
    fun cat(path: String): InputStream = start("cat ${q(path)}").also { it.outputStream.close() }.inputStream

    fun chunk(path: String, index: Long, bytes: Int, into: ByteArray): Int {
        val p = start("dd if=${q(path)} bs=$bytes skip=$index count=1")
        p.outputStream.close()
        var n = 0
        p.inputStream.use { s -> while (n < bytes) { val k = s.read(into, n, bytes - n); if (k < 0) break; n += k } }
        p.waitFor()
        return n
    }
}

/** Blok qurilma yoki himoyalangan faylni 4 MB bo'laklab o'qiydi. */
class RootSource(private val path: String) : ByteSource {
    override val size = Root.size(path)
    private val bytes = 4 shl 20
    private class Slot(var index: Long, var filled: Int, val data: ByteArray)
    private val slots = arrayOf(Slot(-1, 0, ByteArray(bytes)), Slot(-1, 0, ByteArray(bytes)))
    private var turn = 0

    override fun read(pos: Long, buf: ByteArray, off: Int, len: Int): Int {
        if (pos >= size) return -1
        val index = pos / bytes
        val slot = slots.firstOrNull { it.index == index } ?: slots[turn].also { turn = 1 - turn; it.index = index; it.filled = Root.chunk(path, index, bytes, it.data) }
        val at = (pos % bytes).toInt()
        val n = minOf(len, slot.filled - at)
        if (n <= 0) return -1
        System.arraycopy(slot.data, at, buf, off, n)
        return n
    }
}
