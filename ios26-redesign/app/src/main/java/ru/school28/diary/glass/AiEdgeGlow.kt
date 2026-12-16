package ru.school28.diary.glass

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Свечение по краям экрана (в духе Apple Intelligence):
 * по периметру бегут два разноцветных блика в противоположных направлениях.
 */
@Composable
fun AiEdgeGlow(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 34.dp,
    strokeWidth: Dp = 5.dp,
    inset: Dp = 4.dp,
) {
    val colors = Glass.colors
    val transition = rememberInfiniteTransition(label = "aiEdge")
    val phase by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2400, easing = LinearEasing)),
        label = "aiEdgePhase",
    )
    val pulse by transition.animateFloat(
        initialValue = 0.75f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(900, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "aiEdgePulse",
    )
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val insetPx = inset.toPx()
        val stroke = strokeWidth.toPx()
        val radius = CornerRadius(cornerRadius.toPx(), cornerRadius.toPx())
        val rectSize = Size(w - insetPx * 2, h - insetPx * 2)
        val topLeft = Offset(insetPx, insetPx)
        val span = w * 2.2f
        val start1 = Offset(-w + phase * span, 0f)
        val end1 = Offset(-w + phase * span + w * 0.9f, h)
        val brush1 = Brush.linearGradient(
            colors = listOf(
                Color.Transparent,
                colors.accent,
                colors.accentSecondary,
                colors.success,
                Color.Transparent,
            ),
            start = start1,
            end = end1,
        )
        drawRoundRect(
            brush = brush1,
            topLeft = topLeft,
            size = rectSize,
            cornerRadius = radius,
            style = Stroke(width = stroke * 2.6f, cap = StrokeCap.Round, join = StrokeJoin.Round),
            alpha = 0.30f * pulse,
        )
        drawRoundRect(
            brush = brush1,
            topLeft = topLeft,
            size = rectSize,
            cornerRadius = radius,
            style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round),
            alpha = 0.95f * pulse,
        )
        val reverse = 1f - phase
        val start2 = Offset(-w + reverse * span, h)
        val end2 = Offset(-w + reverse * span + w * 0.9f, 0f)
        val brush2 = Brush.linearGradient(
            colors = listOf(
                Color.Transparent,
                colors.warning,
                colors.accentSecondary,
                colors.accent,
                Color.Transparent,
            ),
            start = start2,
            end = end2,
        )
        drawRoundRect(
            brush = brush2,
            topLeft = topLeft,
            size = rectSize,
            cornerRadius = radius,
            style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round),
            alpha = 0.85f * pulse,
        )
    }
}
