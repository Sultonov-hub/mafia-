package uz.qmg.mediadownloader.ui

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Image
import androidx.compose.material.icons.outlined.Movie
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import coil.compose.AsyncImage
import java.util.Locale
import uz.qmg.mediadownloader.data.MediaKind

fun bytes(value: Long): String = when {
    value >= 1L shl 30 -> String.format(Locale.ROOT, "%.2f GB", value / 1073741824.0)
    value >= 1L shl 20 -> String.format(Locale.ROOT, "%.1f MB", value / 1048576.0)
    value >= 1L shl 10 -> "${value shr 10} KB"
    else -> "$value B"
}

fun duration(seconds: Int): String =
    if (seconds >= 3600) "%d:%02d:%02d".format(Locale.ROOT, seconds / 3600, seconds / 60 % 60, seconds % 60)
    else "%d:%02d".format(Locale.ROOT, seconds / 60, seconds % 60)

val cardShape = RoundedCornerShape(18.dp)
val controlShape = RoundedCornerShape(14.dp)

/** Yuklash yo'lagi: to'lgan qism ustidan yorug'lik oqib o'tadi. */
@Composable
fun StreamBar(fraction: Float?, active: Boolean, modifier: Modifier = Modifier, height: Dp = 8.dp) {
    val filled by animateFloatAsState(fraction ?: 0f, tween(450), label = "fill")
    val flow = if (active) {
        val transition = rememberInfiniteTransition(label = "flow")
        val x by transition.animateFloat(0f, 1f, infiniteRepeatable(tween(1300, easing = LinearEasing), RepeatMode.Restart), label = "x")
        x
    } else 0f
    Box(
        modifier.fillMaxWidth().height(height)
            .semantics { progressBarRangeInfo = if (fraction == null) ProgressBarRangeInfo.Indeterminate else ProgressBarRangeInfo(fraction, 0f..1f) }
            .drawBehind {
                val radius = CornerRadius(size.height / 2)
                drawRoundRect(Palette.GraphiteHigh, cornerRadius = radius)
                val band = size.width * 0.3f
                val width = if (fraction == null && active) size.width else size.width * filled
                if (width <= 0f) return@drawBehind
                val at = -band + (width + band * 2) * flow
                val colors = if (fraction == null) listOf(Palette.GraphiteHigh, Palette.Violet, Palette.GraphiteHigh) else listOf(Palette.Violet, Palette.Lilac, Palette.Violet)
                val brush = if (active) Brush.linearGradient(colors, Offset(at - band, 0f), Offset(at + band, 0f)) else Brush.linearGradient(listOf(Palette.Violet, Palette.Violet))
                drawRoundRect(brush, size = Size(width, size.height), cornerRadius = radius)
            },
    )
}

@Composable
fun Thumb(model: Any?, kind: MediaKind, modifier: Modifier = Modifier, scale: ContentScale = ContentScale.Crop, fallback: String? = null) {
    var failed by remember(model) { mutableStateOf(false) }
    Box(modifier.background(Palette.GraphiteHigh), contentAlignment = Alignment.Center) {
        Icon(if (kind == MediaKind.VIDEO) Icons.Outlined.Movie else Icons.Outlined.Image, null, tint = Palette.Line, modifier = Modifier.size(28.dp))
        val shown = if (failed) fallback else model
        if (shown != null) AsyncImage(shown, contentDescription = null, contentScale = scale, modifier = Modifier.fillMaxSize(), onError = { failed = true })
    }
}

@Composable
fun Tag(text: String, color: Color = Palette.Lilac, modifier: Modifier = Modifier) = Text(
    text, modifier.clip(RoundedCornerShape(7.dp)).background(Palette.Ink.copy(alpha = 0.82f)).padding(horizontal = 7.dp, vertical = 3.dp),
    color = color, style = MaterialTheme.typography.labelSmall, maxLines = 1,
)

@Composable
fun ScreenTitle(title: String, subtitle: String? = null) = Column(Modifier.padding(top = 20.dp, bottom = 16.dp)) {
    Text(title, style = MaterialTheme.typography.headlineSmall)
    if (subtitle != null) Text(subtitle, Modifier.padding(top = 4.dp), color = Palette.Muted, style = MaterialTheme.typography.bodyMedium)
}

@Composable
fun EmptyState(icon: ImageVector, title: String, text: String, action: @Composable () -> Unit = {}) = Column(
    Modifier.fillMaxWidth().padding(vertical = 44.dp, horizontal = 24.dp),
    horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp),
) {
    Icon(icon, null, tint = Palette.Violet, modifier = Modifier.size(38.dp))
    Text(title, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
    Text(text, color = Palette.Muted, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
    action()
}

@Composable
fun Busy(text: String) = Row(Modifier.fillMaxWidth().padding(vertical = 28.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
    CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.5.dp)
    Text(text, Modifier.padding(start = 12.dp), color = Palette.Muted, style = MaterialTheme.typography.bodyMedium)
}

@Composable
fun fieldColors() = OutlinedTextFieldDefaults.colors(
    focusedContainerColor = Palette.Graphite, unfocusedContainerColor = Palette.Graphite,
    unfocusedBorderColor = Palette.Line, focusedBorderColor = Palette.Violet, unfocusedPlaceholderColor = Palette.Muted, focusedPlaceholderColor = Palette.Muted,
)

@Composable
fun quietButton() = ButtonDefaults.buttonColors(containerColor = Palette.GraphiteHigh, contentColor = Palette.Text)

@Composable
fun Gap(width: Dp) = Box(Modifier.width(width))

/**
 * Yuklashdan oldin kerakli ruxsatni so'raydi: Android 9 gacha xotira (majburiy),
 * Android 13+ da bildirishnoma (rad etilsa ham yuklash ishlaydi).
 */
@Composable
fun rememberDownloadGate(onDenied: () -> Unit): ((() -> Unit) -> Unit) {
    val context = LocalContext.current
    var pending by remember { mutableStateOf<(() -> Unit)?>(null) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        val action = pending
        pending = null
        if (granted || Build.VERSION.SDK_INT >= 33) action?.invoke() else onDenied()
    }
    return { action ->
        val permission = when {
            Build.VERSION.SDK_INT <= 28 -> Manifest.permission.WRITE_EXTERNAL_STORAGE
            Build.VERSION.SDK_INT >= 33 && !askedNotifications(context) -> Manifest.permission.POST_NOTIFICATIONS
            else -> null
        }
        if (permission == null || ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED) action()
        else {
            pending = action
            launcher.launch(permission)
        }
    }
}

private fun askedNotifications(context: Context): Boolean {
    val prefs = context.getSharedPreferences("prefs", Context.MODE_PRIVATE)
    return prefs.getBoolean("askedNotifications", false).also { if (!it) prefs.edit().putBoolean("askedNotifications", true).apply() }
}
