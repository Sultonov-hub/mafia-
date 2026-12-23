package uz.qmgempire.esimda.core

import java.io.Closeable
import java.io.File
import java.io.FileInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.channels.FileChannel

/** Faqat o'qiladigan, ixtiyoriy joydan o'qish mumkin bo'lgan ma'lumot manbasi. Yozish amali ataylab yo'q. */
interface ByteSource : Closeable {
    val size: Long

    /** [pos] dan boshlab o'qiydi; o'qilgan baytlar soni yoki manba tugagan bo'lsa -1. */
    fun read(pos: Long, buf: ByteArray, off: Int, len: Int): Int
    override fun close() {}
}

class BytesSource(private val data: ByteArray) : ByteSource {
    override val size get() = data.size.toLong()
    override fun read(pos: Long, buf: ByteArray, off: Int, len: Int): Int {
        if (pos >= data.size) return -1
        val n = minOf(len.toLong(), data.size - pos).toInt()
        System.arraycopy(data, pos.toInt(), buf, off, n)
        return n
    }
}

open class ChannelSource(private val channel: FileChannel, private val owner: Closeable? = null) : ByteSource {
    override val size: Long = channel.size()
    override fun read(pos: Long, buf: ByteArray, off: Int, len: Int): Int =
        if (pos >= size) -1 else channel.read(ByteBuffer.wrap(buf, off, len), pos)

    override fun close() {
        channel.close()
        owner?.close()
    }
}

class FileSource(file: File) : ChannelSource(FileInputStream(file).channel)

/** Baytma-bayt o'qishni 64 KB oyna bilan tezlashtiradi. */
class Cursor(private val src: ByteSource, private val window: Int = 1 shl 16) {
    private val buf = ByteArray(window)
    private var start = 0L
    private var filled = 0
    val size get() = src.size

    private fun load(pos: Long): Boolean {
        start = pos
        filled = 0
        while (filled < window) {
            val n = src.read(pos + filled, buf, filled, window - filled)
            if (n <= 0) break
            filled += n
        }
        return filled > 0
    }

    /** Bayt qiymati yoki manba tugagan bo'lsa -1. */
    fun u8(pos: Long): Int {
        val i = pos - start
        if (i in 0 until filled) return buf[i.toInt()].toInt() and 0xFF
        if (pos < 0 || pos >= src.size || !load(pos)) return -1
        return buf[0].toInt() and 0xFF
    }

    fun be16(p: Long): Int = if (u8(p + 1) < 0 || u8(p) < 0) -1 else (u8(p) shl 8) or u8(p + 1)
    fun le16(p: Long): Int = if (u8(p + 1) < 0 || u8(p) < 0) -1 else (u8(p + 1) shl 8) or u8(p)
    fun be32(p: Long): Long = if (u8(p + 3) < 0) -1 else (be16(p).toLong() shl 16) or be16(p + 2).toLong()
    fun le32(p: Long): Long = if (u8(p + 3) < 0) -1 else (le16(p + 2).toLong() shl 16) or le16(p).toLong()
    fun be64(p: Long): Long = if (u8(p + 7) < 0) -1 else (be32(p) shl 32) or be32(p + 4)
    fun ascii(p: Long, n: Int): String = buildString { for (i in 0 until n) u8(p + i).let { if (it >= 0) append(it.toChar()) } }
    fun matches(p: Long, s: String): Boolean = s.indices.all { u8(p + it) == s[it].code }
}

/** Manbaning bir bo'lagini oqim sifatida beradi (konteyner ichidan topilgan fayllar uchun). */
class RegionStream(private val src: ByteSource, private val from: Long, length: Long) : InputStream() {
    private val end = minOf(src.size, from + length)
    private var pos = from
    private val one = ByteArray(1)
    override fun read(): Int = if (read(one, 0, 1) < 1) -1 else one[0].toInt() and 0xFF
    override fun read(b: ByteArray, off: Int, len: Int): Int {
        if (len == 0) return 0
        if (pos >= end) return -1
        val n = src.read(pos, b, off, minOf(len.toLong(), end - pos).toInt())
        if (n > 0) pos += n
        return if (n <= 0) -1 else n
    }

    override fun close() = src.close()
}
