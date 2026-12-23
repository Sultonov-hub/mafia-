package uz.qmgempire.esimda.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import uz.qmgempire.esimda.R
import uz.qmgempire.esimda.core.Status

object C {
    val Violet = Color(0xFF7C3AED)
    val Blue = Color(0xFF2563EB)
    val Bg = Color(0xFF050510)
    val Surface = Color(0xFF101027)
    val High = Color(0xFF1A1A3A)
    val Line = Color(0xFF2B2B55)
    val Cyan = Color(0xFF00D9FF)
    val Good = Color(0xFF00E676)
    val Danger = Color(0xFFFF1744)
    /** #FF1744 mayda matnda qora fonda yetarli o'qilmaydi, matn uchun yorug'roq turi. */
    val DangerText = Color(0xFFFF7088)
    val Warn = Color(0xFFFFC857)
    val Text = Color.White
    val Muted = Color(0xFFABABCF)
    val Lilac = Color(0xFFB794FF)
    val Neon = Brush.linearGradient(listOf(Violet, Blue))
}

fun Status.color() = when (this) {
    Status.ORIGINAL -> C.Good
    Status.BACKUP -> C.Cyan
    Status.CACHE -> C.Warn
    Status.PARTIAL -> C.Lilac
    Status.UNKNOWN -> C.DangerText
}

val LocalMotion = staticCompositionLocalOf { true }

@OptIn(ExperimentalTextApi::class)
private fun manrope(w: Int) = Font(R.font.manrope, FontWeight(w), variationSettings = FontVariation.Settings(FontVariation.weight(w)))
private val Body = FontFamily(manrope(400), manrope(500), manrope(700))
val Tech = FontFamily(Font(R.font.chakra_600, FontWeight.SemiBold), Font(R.font.chakra_700, FontWeight.Bold))

private fun b(size: Int, line: Int, w: Int = 400) = TextStyle(fontFamily = Body, fontSize = size.sp, lineHeight = line.sp, fontWeight = FontWeight(w))
private fun h(size: Int, line: Int, w: Int = 700) = TextStyle(fontFamily = Tech, fontSize = size.sp, lineHeight = line.sp, fontWeight = FontWeight(w))

@Composable
fun EsimdaTheme(motion: Boolean, content: @Composable () -> Unit) = MaterialTheme(
    colorScheme = darkColorScheme(
        primary = C.Violet, onPrimary = Color.White, primaryContainer = Color(0xFF2E1A66), onPrimaryContainer = Color.White, secondary = C.Blue, onSecondary = Color.White,
        secondaryContainer = Color(0xFF17265E), onSecondaryContainer = Color.White, tertiary = C.Cyan, onTertiary = C.Bg, background = C.Bg, onBackground = C.Text, surface = C.Bg, onSurface = C.Text,
        surfaceVariant = C.High, onSurfaceVariant = C.Muted, outline = C.Line, outlineVariant = C.Line, error = C.Danger, onError = Color.White,
        surfaceContainerLowest = C.Bg, surfaceContainerLow = C.Surface, surfaceContainer = C.Surface, surfaceContainerHigh = C.High, surfaceContainerHighest = C.High,
    ),
    typography = Typography(
        displaySmall = h(38, 42), headlineMedium = h(28, 34), headlineSmall = h(23, 29), titleLarge = h(19, 25), titleMedium = h(16, 21), titleSmall = b(14, 19, 700),
        bodyLarge = b(16, 24), bodyMedium = b(14, 21), bodySmall = b(12, 17), labelLarge = b(15, 20, 700), labelMedium = b(12, 16, 700), labelSmall = b(11, 15, 500),
    ),
) { CompositionLocalProvider(LocalMotion provides motion, content = content) }
