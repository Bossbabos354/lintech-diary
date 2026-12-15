package ru.school28.diary.glass

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

private data class ConfettiPiece(
    val dx: Float,
    val dy: Float,
    val rotation: Float,
    val w: Float,
    val h: Float,
    val color: Color,
    val delay: Float,
)

/**
 * Взрыв конфетти поверх экрана. Срабатывает при изменении [trigger] на положительное
 * значение: частицы разлетаются из центра, вращаются и растворяются.
 */
@Composable
fun ConfettiBurst(trigger: Int, modifier: Modifier = Modifier) {
    if (trigger <= 0) return
    val colors = Glass.colors
    val progress = remember(trigger) { Animatable(0f) }
    LaunchedEffect(trigger) {
        progress.snapTo(0f)
        progress.animateTo(1f, animationSpec = tween(durationMillis = 1150, easing = FastOutSlowInEasing))
    }
    val pieces = remember(trigger) {
        val palette = listOf(
            colors.accent,
            colors.accentSecondary,
            colors.success,
            colors.warning,
            colors.danger,
            Color(0xFF42A5F5),
            Color(0xFFFFB300),
        )
        val rnd = Random(trigger * 7919 + 17)
        List(48) {
            val angle = rnd.nextFloat() * 6.2831853f
            val dist = 0.28f + rnd.nextFloat() * 0.6f
            ConfettiPiece(
                dx = cos(angle) * dist,
                dy = sin(angle) * dist - 0.3f,
                rotation = rnd.nextFloat() * 900f - 450f,
                w = 6f + rnd.nextFloat() * 9f,
                h = 3f + rnd.nextFloat() * 5f,
                color = palette[rnd.nextInt(palette.size)],
                delay = rnd.nextFloat() * 0.16f,
            )
        }
    }
    Canvas(modifier.fillMaxSize()) {
        val t = progress.value
        if (t >= 1f) return@Canvas
        val originX = size.width / 2f
        val originY = size.height * 0.4f
        pieces.forEach { p ->
            val local = ((t - p.delay) / (1f - 0.16f)).coerceIn(0f, 1f)
            if (local <= 0f) return@forEach
            val ease = 1f - (1f - local) * (1f - local)
            val x = originX + p.dx * size.width * ease
            val y = originY + p.dy * size.height * ease + local * local * size.height * 0.35f
            val alpha = (1f - local * local).coerceIn(0f, 1f)
            val scale = 0.6f + 0.4f * (1f - local)
            rotate(degrees = p.rotation * local, pivot = Offset(x, y)) {
                drawRoundRect(
                    color = p.color.copy(alpha = alpha),
                    topLeft = Offset(x - p.w / 2f, y - p.h / 2f),
                    size = Size(p.w * scale, p.h * scale),
                    cornerRadius = CornerRadius(1.5f, 1.5f),
                )
            }
        }
    }
}
