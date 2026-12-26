package uz.qmgempire.esimda.core

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.ZoneId

data class Query(
    val kinds: Set<Kind> = emptySet(), val from: Long? = null, val to: Long? = null, val app: String? = null,
    val label: String? = null, val minSize: Long? = null, val maxSize: Long? = null, val damaged: Boolean = false, val text: String = "",
)

/** Oddiy o'zbekcha so'rovni filtrlarga aylantiradi: "o'tgan yil telegram videolar", "katta rasmlar 2023". */
object SmartQuery {
    private val months = listOf("yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr")
    val labels = mapOf(
        "odam" to "Odamlar", "selfi" to "Odamlar", "oila" to "Odamlar", "bola" to "Odamlar", "tabiat" to "Tabiat", "tog" to "Tabiat", "gul" to "Tabiat", "dengiz" to "Tabiat",
        "ovqat" to "Taom", "taom" to "Taom", "hayvon" to "Hayvonlar", "mushuk" to "Hayvonlar", "kuchuk" to "Hayvonlar", "it" to "Hayvonlar",
        "mashina" to "Transport", "transport" to "Transport", "bino" to "Shahar va binolar", "shahar" to "Shahar va binolar", "hujjatrasm" to "Hujjat va matn",
        "toy" to "Tadbir va bayram", "bayram" to "Tadbir va bayram",
    )

    private fun norm(s: String) = s.lowercase().replace(Regex("[‘’ʻʼ`']"), "")
    private fun stem(w: String) = w.replace(Regex("(lar|larni|larim|larimni|dagi|ning|ni|dan|da)$"), "")

    fun parse(raw: String, today: LocalDate = LocalDate.now(), zone: ZoneId = ZoneId.systemDefault()): Query {
        val words = norm(raw).split(Regex("[\\s,]+")).filter { it.isNotBlank() }.toMutableList()
        val rest = ArrayList<String>()
        val kinds = HashSet<Kind>()
        var app: String? = null; var label: String? = null; var min: Long? = null; var max: Long? = null; var damaged = false
        var year: Int? = null; var month: Int? = null; var range: Pair<LocalDate, LocalDate>? = null
        var i = 0
        while (i < words.size) {
            val w = words[i]
            val s = stem(w)
            val next = words.getOrNull(i + 1)
            val shift = when (w) { "otgan" -> 1L; "bu", "shu" -> 0L; else -> null }
            when {
                shift != null && next?.startsWith("yil") == true -> { year = today.year - shift.toInt(); i++ }
                shift != null && next?.let { it.startsWith("oy") } == true -> { val d = today.minusMonths(shift); year = d.year; month = d.monthValue; i++ }
                shift != null && next?.startsWith("hafta") == true -> { val m = today.with(DayOfWeek.MONDAY).minusWeeks(shift); range = m to m.plusDays(7); i++ }
                w == "bugun" || w == "bugungi" -> range = today to today.plusDays(1)
                w == "kecha" || w == "kechagi" -> range = today.minusDays(1) to today
                Regex("(19|20)\\d\\d").matches(w.take(4)) && w.drop(4).let { it.isEmpty() || it.startsWith("-") || it.startsWith("yil") } -> { year = w.take(4).toInt(); if (next?.startsWith("yil") == true) i++ }
                months.indexOfFirst { w.startsWith(it) && (it != "may" || w.length <= 5) }.let { m -> if (m >= 0) month = m + 1; m >= 0 } -> Unit
                s in setOf("rasm", "foto", "surat", "photo") -> kinds += Kind.IMAGE
                s in setOf("video", "kino", "rolik") -> kinds += Kind.VIDEO
                s in setOf("audio", "musiqa", "ovoz", "qoshiq") -> kinds += Kind.AUDIO
                s in setOf("hujjat", "pdf", "word", "excel") -> kinds += Kind.DOCUMENT
                s in setOf("telegram", "tg") -> app = "Telegram"
                s in setOf("whatsapp", "vatsap") -> app = "WhatsApp"
                s in setOf("instagram", "insta") -> app = "Instagram"
                s in setOf("kamera", "camera") -> app = Places.CAMERA
                s == "katta" -> min = 10L shl 20
                s == "kichik" -> max = 200L shl 10
                s.startsWith("buzil") || s == "buzuq" -> damaged = true
                labels[s] != null -> label = labels[s]
                w == "yil" || w == "yilgi" || w == "oy" -> Unit
                else -> rest += w
            }
            i++
        }
        if (range == null && (year != null || month != null)) {
            val y = year ?: if (month!! > today.monthValue) today.year - 1 else today.year
            range = month?.let { LocalDate.of(y, it, 1).let { d -> d to d.plusMonths(1) } } ?: (LocalDate.of(y, 1, 1) to LocalDate.of(y + 1, 1, 1))
        }
        fun ms(d: LocalDate) = d.atStartOfDay(zone).toInstant().toEpochMilli()
        return Query(kinds, range?.first?.let(::ms), range?.second?.let(::ms), app, label, min, max, damaged, rest.joinToString(" "))
    }
}
