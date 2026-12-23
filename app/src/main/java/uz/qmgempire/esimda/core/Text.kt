package uz.qmgempire.esimda.core

import java.util.Locale

/**
 * Matnlar o'zbekcha yoziladi. Boshqa til qo'shish uchun assets/i18n/<til>.json da
 * "o'zbekcha matn": "tarjima" juftliklari beriladi va [table] ga yuklanadi.
 */
object Lang { @Volatile var table: Map<String, String> = emptyMap() }

fun t(uz: String, vararg args: Any?): String {
    val s = Lang.table[uz] ?: uz
    return if (args.isEmpty()) s else s.format(Locale.ROOT, *args)
}

fun humanSize(b: Long): String = when {
    b < 1024 -> "$b B"
    b < 1024 * 1024 -> "%.0f KB".format(Locale.ROOT, b / 1024.0)
    b < 1L shl 30 -> "%.1f MB".format(Locale.ROOT, b / 1048576.0)
    else -> "%.2f GB".format(Locale.ROOT, b / 1073741824.0)
}

fun humanCount(n: Long): String = "%,d".format(Locale.ROOT, n).replace(',', ' ')
fun humanCount(n: Int) = humanCount(n.toLong())
