package uz.qmg.mediadownloader.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import uz.qmg.mediadownloader.R

object Palette {
    val Ink = Color(0xFF0B0A0F)
    val Graphite = Color(0xFF17151D)
    val GraphiteHigh = Color(0xFF242130)
    val Line = Color(0xFF332F42)
    val Violet = Color(0xFF7C4DFF)
    val Lilac = Color(0xFFBBA4FF)
    val Text = Color(0xFFF2EFFA)
    val Muted = Color(0xFFA7A1B8)
    val Good = Color(0xFF6FE0B0)
    val Warn = Color(0xFFFFC46B)
    val Bad = Color(0xFFFF8A94)
}

@OptIn(ExperimentalTextApi::class)
private fun weight(w: Int) = Font(R.font.manrope, FontWeight(w), variationSettings = FontVariation.Settings(FontVariation.weight(w)))
private val Manrope = FontFamily(weight(400), weight(500), weight(700), weight(800))

private fun style(size: Int, line: Int, weight: Int, tracking: Double = 0.0) =
    TextStyle(fontFamily = Manrope, fontSize = size.sp, lineHeight = line.sp, fontWeight = FontWeight(weight), letterSpacing = tracking.sp)

private val type = Typography(
    displaySmall = style(34, 39, 800, -0.8),
    headlineSmall = style(24, 30, 800, -0.4),
    titleLarge = style(19, 25, 700),
    titleMedium = style(16, 22, 700),
    titleSmall = style(14, 19, 700),
    bodyLarge = style(16, 24, 400),
    bodyMedium = style(14, 21, 400),
    bodySmall = style(13, 18, 400),
    labelLarge = style(14, 18, 700),
    labelMedium = style(12, 16, 700),
    labelSmall = style(11, 14, 700),
)

@Composable
fun QmgTheme(content: @Composable () -> Unit) = MaterialTheme(
    colorScheme = darkColorScheme(
        primary = Palette.Violet, onPrimary = Color.White, primaryContainer = Color(0xFF35246E), onPrimaryContainer = Palette.Text,
        secondary = Palette.Lilac, onSecondary = Palette.Ink, secondaryContainer = Color(0xFF35246E), onSecondaryContainer = Palette.Text,
        background = Palette.Ink, onBackground = Palette.Text, surface = Palette.Ink, onSurface = Palette.Text,
        surfaceVariant = Palette.GraphiteHigh, onSurfaceVariant = Palette.Muted, outline = Palette.Line, outlineVariant = Palette.Line,
        surfaceContainerLowest = Palette.Ink, surfaceContainerLow = Palette.Graphite, surfaceContainer = Palette.Graphite,
        surfaceContainerHigh = Palette.GraphiteHigh, surfaceContainerHighest = Palette.GraphiteHigh, error = Palette.Bad, onError = Palette.Ink,
    ),
    typography = type,
    content = content,
)
