package uz.qmgempire.esimda.core

import java.io.Closeable
import java.io.InputStream
import java.nio.channels.SeekableByteChannel
import org.apache.commons.compress.archivers.zip.ZipArchiveEntry
import org.apache.commons.compress.archivers.zip.ZipFile

/** Eksport arxivi: ZIP yoki papka bo'lishidan qat'i nazar bir xil ko'rinishda. */
interface Archive : Closeable {
    data class Entry(val path: String, val size: Long, val time: Long, val id: String = path) { val name get() = path.substringAfterLast('/') }

    val entries: List<Entry>
    fun open(e: Entry): InputStream
    override fun close() {}
}

class ZipArchive(channel: SeekableByteChannel) : Archive {
    @Suppress("DEPRECATION") // 1.25 va 1.27 bilan bir xil ishlaydi
    private val zip = ZipFile(channel)
    override val entries: List<Archive.Entry> = zip.entries.asSequence()
        .filter { !it.isDirectory && !it.name.startsWith("__MACOSX") }
        .map { Archive.Entry(it.name, it.size, it.time) }.toList()

    override fun open(e: Archive.Entry): InputStream {
        val entry: ZipArchiveEntry = zip.getEntry(e.path) ?: error("Arxivda yo‘q: ${e.path}")
        if (entry.generalPurposeBit.usesEncryption()) error("Arxiv parol bilan yopilgan")
        return zip.getInputStream(entry)
    }

    override fun close() = zip.close()
}
