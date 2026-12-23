package uz.qmgempire.esimda.core

data class Carved(val offset: Long, val length: Long, val type: FileType, val complete: Boolean, val note: String)

/**
 * Fayl imzolari bo'yicha qidirish (carving): kesh konteyneri, disk obrazi yoki shifrlanmagan
 * SD karta blokidan fayllarni topadi. Hech narsa yozmaydi.
 */
class Carver(
    private val step: Int = 1,
    private val kinds: Set<Kind> = setOf(Kind.IMAGE, Kind.VIDEO, Kind.AUDIO, Kind.DOCUMENT),
    private val minSize: Long = 1024,
    private val minPartial: Long = 8192,
) {
    private val hot = BooleanArray(256).also { t -> intArrayOf(0xFF, 0x89, 'G'.code, 'R'.code, 'I'.code, 'O'.code, '%'.code, 'P'.code, 0x1A, 0).forEach { t[it] = true } }

    fun scan(src: ByteSource, onProgress: (Long) -> Boolean = { true }, onFound: (Carved) -> Unit) {
        val walker = Cursor(src, 1 shl 20)
        val probe = Cursor(src)
        var p = 0L
        var tick = 0L
        while (p < src.size) {
            if (p - tick >= 1 shl 20) { tick = p; if (!onProgress(p)) return }
            val b = walker.u8(p)
            if (b < 0) { p = (p / BLOCK + 1) * BLOCK; continue } // o'qib bo'lmagan joydan o'tib ketamiz
            if (hot[b] && quick(walker, p, b)) {
                val type = Formats.sniff(probe, p)
                // Sof AAC/MP3 kadrlari tasodifiy baytlarga o'xshaydi: faqat ID3 bilan boshlanganlari olinadi
                if (type != null && type.kind in kinds && type != FileType.AAC && !(type == FileType.MP3 && b == 0xFF)) {
                    val e = Formats.extent(probe, p, type)
                    val keep = if (e.complete) e.length >= minSize else e.length >= minPartial && type in PARTIAL_OK
                    if (keep) onFound(Carved(p, e.length, type, e.complete, e.note))
                    if (e.complete && e.length > 0) {
                        p += if (step == 1) e.length else (e.length + step - 1) / step * step
                        continue
                    }
                }
            }
            p += step
        }
        onProgress(src.size)
    }

    private fun quick(c: Cursor, p: Long, b: Int): Boolean = when (b) {
        0xFF -> c.u8(p + 1) == 0xD8 && c.u8(p + 2) == 0xFF
        0 -> c.u8(p + 4) == 'f'.code && c.u8(p + 5) == 't'.code
        'P'.code -> c.u8(p + 1) == 'K'.code && c.u8(p + 2) == 3
        else -> true
    }

    private companion object {
        const val BLOCK = 1L shl 20
        val PARTIAL_OK = setOf(FileType.JPEG, FileType.PNG, FileType.GIF, FileType.OGG)
    }
}
