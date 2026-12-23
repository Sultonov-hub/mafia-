package uz.qmg.mediadownloader.ui

import android.content.ActivityNotFoundException
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import uz.qmg.mediadownloader.data.DownloadRow

/** Bufer faqat foydalanuvchi "Joylash" tugmasini bosganda o'qiladi. */
fun clipboard(context: Context): String? =
    context.getSystemService(ClipboardManager::class.java).primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(context)?.toString()?.trim()?.take(4000)?.ifEmpty { null }

fun openFile(context: Context, row: DownloadRow, model: MainViewModel) {
    val uri = Uri.parse(row.contentUri ?: return)
    if (!model.graph.gallery.exists(row.contentUri)) return model.say("Fayl galereyadan o‘chirilgan")
    launch(context, model, Intent(Intent.ACTION_VIEW).setDataAndType(uri, row.mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
}

fun shareFile(context: Context, row: DownloadRow, model: MainViewModel) {
    val uri = Uri.parse(row.contentUri ?: return)
    if (!model.graph.gallery.exists(row.contentUri)) return model.say("Fayl galereyadan o‘chirilgan")
    val send = Intent(Intent.ACTION_SEND).setType(row.mime).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    send.clipData = android.content.ClipData.newRawUri(null, uri)
    launch(context, model, Intent.createChooser(send, "Ulashish"))
}

fun openWeb(context: Context, url: String, model: MainViewModel) {
    if (url.startsWith("https://")) launch(context, model, Intent(Intent.ACTION_VIEW, Uri.parse(url)))
}

private fun launch(context: Context, model: MainViewModel, intent: Intent) = try {
    context.startActivity(intent)
} catch (_: ActivityNotFoundException) {
    model.say("Buni ochadigan ilova topilmadi")
}
