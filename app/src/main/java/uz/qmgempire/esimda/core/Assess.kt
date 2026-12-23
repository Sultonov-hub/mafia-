package uz.qmgempire.esimda.core

/** Topshiriqdagi beshta holat. */
enum class Status(val title: String) {
    ORIGINAL("Mavjud original fayl"),
    BACKUP("Backupdan topilgan fayl"),
    CACHE("Kesh yoki thumbnail nusxasi"),
    PARTIAL("Qisman tiklangan fayl"),
    UNKNOWN("Tiklash imkoni aniqlanmadi"),
}

enum class Origin(val title: String, val explain: String) {
    GALLERY("Galereya", "Fayl telefonda bor, o‘chirilmagan."),
    TRASH("Savat", "Fayl o‘chirilgan, lekin Android savatida hali to‘liq saqlanib turibdi."),
    RECYCLE("Ilova savati", "Galereya yoki fayl menejeri savatida qolgan fayl."),
    HIDDEN("Yashirin joy", "Galereyada ko‘rinmaydigan papkada yoki kengaytmasiz saqlangan fayl."),
    THUMBNAIL("Thumbnail", "Bu kichraytirilgan nusxa. Original rasm emas, sifati past."),
    CACHE("Kesh ichidan", "Ilova keshidan ajratib olindi. Original fayl emas."),
    BACKUP("Backup fayli", "Siz tanlagan zaxira yoki eksport faylidan topildi."),
    DISK("Xotira bloki", "SD karta yoki disk obrazidan imzo bo‘yicha topildi. Asl nomi va sanasi saqlanmagan."),
}

data class Verdict(val status: Status, val confidence: Int, val reason: String)

/** Tiklanish ishonchliligini ochiq qoidalar asosida hisoblaydi: natijani doim tushuntirib berish mumkin. */
object Assess {
    fun judge(origin: Origin, type: FileType?, extent: Extent?): Verdict {
        if (type == null) return Verdict(Status.UNKNOWN, 0, "Fayl turi tanilmadi yoki boshi ustidan yozib yuborilgan.")
        val copy = origin == Origin.THUMBNAIL || origin == Origin.CACHE
        if (extent != null && !extent.complete) {
            val note = extent.note.ifBlank { "Fayl to‘liq emas" }
            return when {
                extent.length < 512 -> Verdict(Status.UNKNOWN, 5, "$note. Ochiladigan qismi qolmagan.")
                copy -> Verdict(Status.CACHE, 25, "$note. ${origin.explain}")
                type in setOf(FileType.MP4, FileType.MOV, FileType.GP3, FileType.HEIC) -> Verdict(Status.PARTIAL, 15, "$note. Odatda bunday fayl ochilmaydi.")
                else -> Verdict(Status.PARTIAL, 40, "$note. Bir qismi ochilishi mumkin.")
            }
        }
        val checked = extent != null
        return when (origin) {
            Origin.GALLERY -> Verdict(Status.ORIGINAL, if (checked) 100 else 95, origin.explain)
            Origin.TRASH -> Verdict(Status.ORIGINAL, if (checked) 99 else 90, origin.explain)
            Origin.RECYCLE, Origin.HIDDEN -> Verdict(Status.ORIGINAL, if (checked) 95 else 80, origin.explain)
            Origin.BACKUP -> Verdict(Status.BACKUP, if (checked) 95 else 85, origin.explain)
            Origin.THUMBNAIL -> Verdict(Status.CACHE, 60, origin.explain)
            Origin.CACHE -> Verdict(Status.CACHE, 55, origin.explain)
            Origin.DISK -> Verdict(Status.PARTIAL, 75, origin.explain + " Tuzilishi butun, lekin ichini ko‘rib tekshiring.")
        }
    }
}

/** Rasmlarning o'xshashligini 64 bitli dHash bilan solishtirish. */
object Similarity {
    /** [gray] — 9x8 o'lchamdagi yorqinliklar, qatorma-qator. */
    fun dHash(gray: IntArray): Long {
        require(gray.size == 72)
        var h = 0L
        for (y in 0 until 8) for (x in 0 until 8) h = (h shl 1) or if (gray[y * 9 + x] > gray[y * 9 + x + 1]) 1L else 0L
        return h
    }

    fun distance(a: Long, b: Long) = java.lang.Long.bitCount(a xor b)

    /** O'xshash rasmlar guruhlari. Bir xil rangli (naqshsiz) rasmlar hisobga olinmaydi. */
    fun <T> groups(items: List<Pair<T, Long>>, max: Int = 5): List<List<T>> {
        val usable = items.filter { java.lang.Long.bitCount(it.second) in 6..58 }
        val used = BooleanArray(usable.size)
        val out = ArrayList<List<T>>()
        for (i in usable.indices) {
            if (used[i]) continue
            val g = arrayListOf(usable[i].first)
            for (j in i + 1 until usable.size) if (!used[j] && distance(usable[i].second, usable[j].second) <= max) { used[j] = true; g += usable[j].first }
            if (g.size > 1) out += g
        }
        return out
    }
}
