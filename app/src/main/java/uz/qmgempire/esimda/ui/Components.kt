package uz.qmgempire.esimda.ui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt
import uz.qmgempire.esimda.core.t

val Round = RoundedCornerShape(18.dp)

fun Modifier.backdrop() = background(C.Bg).drawBehind {
    drawRect(Brush.radialGradient(listOf(C.Violet.copy(alpha = .34f), Color.Transparent), Offset(size.width * .1f, 0f), size.width * .95f))
    drawRect(Brush.radialGradient(listOf(C.Blue.copy(alpha = .26f), Color.Transparent), Offset(size.width, size.height * .32f), size.width * .8f))
}

/** Shisha panel: yarim shaffof sirt va chap yuqoridan yorug'lik tushgan chekka. */
fun Modifier.glass(shape: RoundedCornerShape = Round, glow: Color = C.Violet, strong: Boolean = false) = clip(shape)
    .background(Brush.linearGradient(listOf(C.High.copy(alpha = if (strong) .95f else .72f), C.Surface.copy(alpha = .82f))))
    .border(BorderStroke(1.dp, Brush.linearGradient(listOf(glow.copy(alpha = .75f), Color.White.copy(alpha = .06f), Color.White.copy(alpha = .10f)))), shape)

@Composable
fun Modifier.press(enabled: Boolean = true, role: Role = Role.Button, onClick: () -> Unit): Modifier {
    val source = remember { MutableInteractionSource() }
    val down by source.collectIsPressedAsState()
    val s by animateFloatAsState(if (down) .96f else 1f, label = "press")
    return scale(s).clickable(source, null, enabled, role = role, onClick = onClick)
}

/** Sarlavha, aylantiriladigan tana va pastda doim ko'rinib turadigan tugmalar. */
@Composable
fun Page(title: String, onBack: (() -> Unit)?, actions: @Composable RowScope.() -> Unit = {}, bottom: (@Composable ColumnScope.() -> Unit)? = null, scroll: Boolean = true, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.fillMaxSize().backdrop().windowInsetsPadding(WindowInsets.safeDrawing), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.widthIn(max = 720.dp).fillMaxWidth().height(56.dp).padding(start = if (onBack == null) 20.dp else 4.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            if (onBack != null) IconButton(onBack) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, t("Orqaga")) }
            Text(title, Modifier.weight(1f), style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
            actions()
        }
        val body = Modifier.weight(1f).widthIn(max = 720.dp).fillMaxWidth()
        Column(if (scroll) body.verticalScroll(rememberScrollState()).padding(horizontal = 20.dp) else body, verticalArrangement = Arrangement.spacedBy(14.dp)) {
            content()
            if (scroll) Spacer(Modifier.height(20.dp))
        }
        if (bottom != null) Column(Modifier.widthIn(max = 720.dp).fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp), content = bottom)
    }
}

@Composable
fun NeonButton(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, enabled: Boolean = true, tag: String = "", onClick: () -> Unit) = Row(
    modifier.fillMaxWidth().heightIn(min = 54.dp).press(enabled, onClick = onClick).clip(RoundedCornerShape(16.dp)).background(if (enabled) C.Neon else Brush.linearGradient(listOf(C.High, C.High))).padding(horizontal = 18.dp, vertical = 12.dp).testTag(tag),
    Arrangement.Center, Alignment.CenterVertically,
) {
    val tint = if (enabled) Color.White else C.Muted
    if (icon != null) { Icon(icon, null, Modifier.size(20.dp), tint); Spacer(Modifier.width(10.dp)) }
    Text(text, color = tint, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center)
}

@Composable
fun GhostButton(text: String, modifier: Modifier = Modifier, icon: ImageVector? = null, color: Color = C.Text, enabled: Boolean = true, tag: String = "", onClick: () -> Unit) = Row(
    modifier.fillMaxWidth().heightIn(min = 50.dp).press(enabled, onClick = onClick).clip(RoundedCornerShape(16.dp)).border(1.dp, C.Line, RoundedCornerShape(16.dp)).background(C.Surface.copy(alpha = .6f)).padding(horizontal = 16.dp, vertical = 10.dp).testTag(tag),
    Arrangement.Center, Alignment.CenterVertically,
) {
    val tint = if (enabled) color else C.Muted.copy(alpha = .6f)
    if (icon != null) { Icon(icon, null, Modifier.size(19.dp), tint); Spacer(Modifier.width(9.dp)) }
    Text(text, color = tint, style = MaterialTheme.typography.labelLarge, textAlign = TextAlign.Center)
}

@Composable
fun Glass(modifier: Modifier = Modifier, glow: Color = C.Line, pad: Dp = 16.dp, onClick: (() -> Unit)? = null, tag: String = "", content: @Composable ColumnScope.() -> Unit) =
    Column((if (onClick != null) modifier.press(onClick = onClick) else modifier).fillMaxWidth().glass(glow = glow).padding(pad).testTag(tag), verticalArrangement = Arrangement.spacedBy(8.dp), content = content)

/** Qatlamlab chizilgan, hajmli ko'rinadigan ikonka. */
@Composable
fun DepthIcon(icon: ImageVector, color: Color, size: Dp = 30.dp) = Box(Modifier.size(size + 8.dp)) {
    for (i in 4 downTo 1) Icon(icon, null, Modifier.size(size).offset((i * 1.3f).dp, (i * 1.3f).dp), lerp(color, C.Bg, .35f + i * .12f))
    Icon(icon, null, Modifier.size(size), lerp(color, Color.White, .35f))
}

@Composable
fun RowItem(icon: ImageVector, title: String, text: String = "", color: Color = C.Lilac, onClick: (() -> Unit)? = null, tag: String = "", trailing: @Composable () -> Unit = {}) = Row(
    (if (onClick != null) Modifier.press(onClick = onClick) else Modifier).fillMaxWidth().glass(glow = C.Line).padding(14.dp).testTag(tag), Arrangement.spacedBy(12.dp), Alignment.CenterVertically,
) {
    DepthIcon(icon, color, 24.dp)
    Column(Modifier.weight(1f)) {
        Text(title, style = MaterialTheme.typography.titleSmall)
        if (text.isNotBlank()) Text(text, style = MaterialTheme.typography.bodySmall, color = C.Muted)
    }
    trailing()
}

@Composable
fun Toggle(icon: ImageVector, title: String, text: String, on: Boolean, tag: String = "", onChange: (Boolean) -> Unit) = RowItem(icon, title, text, onClick = { onChange(!on) }, tag = tag) {
    Switch(on, onChange, Modifier.semantics { contentDescription = title }, colors = SwitchDefaults.colors(checkedTrackColor = C.Violet, checkedThumbColor = Color.White, uncheckedTrackColor = C.High, uncheckedBorderColor = C.Line))
}

@Composable
fun Pill(text: String, selected: Boolean, color: Color = C.Violet, tag: String = "", onClick: () -> Unit) = Box(
    Modifier.heightIn(min = 40.dp).press(onClick = onClick).clip(RoundedCornerShape(12.dp)).background(if (selected) color.copy(alpha = .38f) else C.Surface).border(1.dp, if (selected) color else C.Line, RoundedCornerShape(12.dp)).padding(horizontal = 14.dp, vertical = 9.dp).testTag(tag),
    Alignment.Center,
) { Text(text, style = MaterialTheme.typography.labelMedium, color = if (selected) C.Text else C.Muted) }

@Composable
fun Pills(content: @Composable RowScope.() -> Unit) = Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 20.dp), Arrangement.spacedBy(8.dp), content = content)

@Composable
fun Tag(text: String, color: Color) = Text(text, Modifier.clip(RoundedCornerShape(7.dp)).background(color.copy(alpha = .16f)).padding(horizontal = 8.dp, vertical = 3.dp), lerp(color, Color.White, .4f), style = MaterialTheme.typography.labelSmall)

@Composable fun H(text: String) = Text(text, Modifier.padding(top = 6.dp), style = MaterialTheme.typography.titleMedium)
@Composable fun P(text: String, color: Color = C.Muted, modifier: Modifier = Modifier) = Text(text, modifier, color, style = MaterialTheme.typography.bodyMedium)

@Composable
fun Note(text: String, color: Color = C.Cyan) = Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(color.copy(alpha = .09f)).height(IntrinsicSize.Min)) {
    Box(Modifier.width(3.dp).fillMaxHeight().background(color))
    Text(text, Modifier.padding(12.dp), lerp(color, Color.White, .72f), style = MaterialTheme.typography.bodyMedium)
}

@Composable
fun Empty(icon: ImageVector, title: String, text: String, button: String? = null, onClick: () -> Unit = {}) = Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 40.dp), Arrangement.spacedBy(12.dp), Alignment.CenterHorizontally) {
    DepthIcon(icon, C.Violet, 48.dp)
    Text(title, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
    Text(text, style = MaterialTheme.typography.bodyMedium, color = C.Muted, textAlign = TextAlign.Center)
    if (button != null) NeonButton(button, onClick = onClick)
}

@Composable
fun Bar(fraction: Float?, modifier: Modifier = Modifier) {
    val turn = if (fraction == null) rotation(90f) else 0f
    Canvas(modifier.fillMaxWidth().height(6.dp)) {
        val r = androidx.compose.ui.geometry.CornerRadius(size.height)
        drawRoundRect(C.High, cornerRadius = r)
        if (fraction != null) drawRoundRect(Brush.horizontalGradient(listOf(C.Violet, C.Cyan)), size = Size(size.width * fraction.coerceIn(0f, 1f), size.height), cornerRadius = r)
        else drawRoundRect(C.Cyan, Offset((turn % 360) / 360 * size.width * .75f, 0f), Size(size.width * .25f, size.height), r)
    }
}

/** Animatsiya o'chirilgan bo'lsa qotib turadi. */
@Composable
fun rotation(degreesPerSecond: Float): Float {
    val on = LocalMotion.current
    var a by remember { mutableFloatStateOf(24f) }
    LaunchedEffect(on) {
        if (!on) return@LaunchedEffect
        var last = withFrameNanos { it }
        while (true) withFrameNanos { now -> if (now - last > 30_000_000) { a = (a + degreesPerSecond * ((now - last) / 1e9f).coerceAtMost(.1f)) % 360_000f; last = now } }
    }
    return a
}

private const val DOTS = 170
private val sphere = FloatArray(DOTS * 3).also { s ->
    val golden = PI * (3 - sqrt(5.0))
    for (i in 0 until DOTS) {
        val y = 1 - 2 * (i + .5) / DOTS
        val r = sqrt(1 - y * y)
        s[i * 3] = (cos(golden * i) * r).toFloat(); s[i * 3 + 1] = y.toFloat(); s[i * 3 + 2] = (sin(golden * i) * r).toFloat()
    }
}

/**
 * Xotira yadrosi: aylanuvchi 3D sfera. [fraction] berilsa, yonib turgan nuqtalar ulushi
 * skanerlashning haqiqiy foizini ko'rsatadi (pastdan yuqoriga to'ladi).
 */
@Composable
fun MemoryCore(modifier: Modifier = Modifier, fraction: Float? = null, busy: Boolean = false, content: @Composable BoxScope.() -> Unit = {}) {
    val a = rotation(if (busy) 46f else 14f)
    Box(modifier.aspectRatio(1f), Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val r = size.minDimension * .36f
            drawCircle(Brush.radialGradient(listOf(C.Violet.copy(alpha = .55f), C.Blue.copy(alpha = .16f), Color.Transparent), center, r * 1.38f), r * 1.38f)
            val rad = a * (PI / 180).toFloat()
            val ca = cos(rad); val sa = sin(rad); val ct = .94f; val st = .34f
            for (i in 0 until DOTS) {
                val x0 = sphere[i * 3]; val y0 = sphere[i * 3 + 1]; val z0 = sphere[i * 3 + 2]
                val x = x0 * ca + z0 * sa; val z1 = z0 * ca - x0 * sa
                val y = y0 * ct - z1 * st; val z = y0 * st + z1 * ct
                val near = (z + 1) / 2
                val lit = fraction == null || (1 - y0) / 2 > 1 - fraction
                val color = if (!lit) C.Line else if (fraction != null) lerp(C.Blue, C.Cyan, near) else lerp(C.Violet, C.Cyan, (y + 1) / 2)
                drawCircle(color.copy(alpha = .25f + .75f * near), r * (.012f + .022f * near), Offset(center.x + x * r * (1 + z * .08f), center.y + y * r * (1 + z * .08f)))
            }
            for (k in 0..1) rotate(if (k == 0) -22f else 30f) {
                val w = r * (2.5f + k * .22f); val h = r * (.62f + k * .1f)
                drawArc(Brush.sweepGradient(listOf(Color.Transparent, if (k == 0) C.Cyan else C.Violet, Color.Transparent), center), a * (if (k == 0) 2f else -1.4f), 230f, false, Offset(center.x - w / 2, center.y - h / 2), Size(w, h), style = Stroke(r * .014f))
            }
        }
        content()
    }
}

@Composable fun Muted(text: String, modifier: Modifier = Modifier) = Text(text, modifier, C.Muted, style = MaterialTheme.typography.bodySmall)
