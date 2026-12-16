package ru.school28.diary.glass

import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.SweepGradient
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Spacer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Свечение по краям экрана (в духе Apple Intelligence):
 * по периметру бегут разноцветные блики.
 *
 * Шейдеры и Matrix создаются один раз в drawWithCache; каждый кадр меняется
 * только локальная матрица готового SweepGradient, без аллокаций Brush/Path.
 */
@Composable
fun AiEdgeGlow(
    modifier: Modifier = Modifier,
    cornerRadius: Dp = 34.dp,
    strokeWidth: Dp = 5.dp,
    inset: Dp = 4.dp,
) {
    val colors = Glass.colors
    val lowEnd = DevicePerf.isLowEnd(LocalContext.current)
    val transition = rememberInfiniteTransition(label = "aiEdge")
    val phase = transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2400, easing = LinearEasing)),
        label = "aiEdgePhase",
    )
    val pulse = transition.animateFloat(
        initialValue = 0.8f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(900, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "aiEdgePulse",
    )
    val paint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            style = Paint.Style.STROKE
            strokeCap = Paint.Cap.ROUND
            strokeJoin = Paint.Join.ROUND
        }
    }

    Spacer(
        modifier = modifier.drawWithCache {
            val insetPx = inset.toPx()
            val strokePx = strokeWidth.toPx()
            val radiusPx = cornerRadius.toPx()
            val left = insetPx
            val top = insetPx
            val right = size.width - insetPx
            val bottom = size.height - insetPx
            val cx = size.width / 2f
            val cy = size.height / 2f

            val positions = floatArrayOf(0f, 0.12f, 0.22f, 0.34f, 0.5f, 0.62f, 0.72f, 0.84f, 1f)
            val clear = android.graphics.Color.TRANSPARENT
            val shader1 = SweepGradient(
                cx,
                cy,
                intArrayOf(
                    colors.accent.toArgb(),
                    colors.accentSecondary.toArgb(),
                    colors.success.toArgb(),
                    clear,
                    colors.accent.toArgb(),
                    colors.accentSecondary.toArgb(),
                    colors.accentThird.toArgb(),
                    clear,
                    colors.accent.toArgb(),
                ),
                positions,
            )
            val shader2 = SweepGradient(
                cx,
                cy,
                intArrayOf(
                    colors.warning.toArgb(),
                    colors.accentSecondary.toArgb(),
                    colors.accent.toArgb(),
                    clear,
                    colors.warning.toArgb(),
                    colors.accentSecondary.toArgb(),
                    colors.accent.toArgb(),
                    clear,
                    colors.warning.toArgb(),
                ),
                positions,
            )
            val matrix1 = Matrix()
            val matrix2 = Matrix()

            onDrawBehind {
                val p = if (lowEnd) 0f else phase.value
                val a = if (lowEnd) 0.9f else pulse.value
                val canvas = drawContext.canvas.nativeCanvas
                val angle = p * 360f

                matrix1.setRotate(angle, cx, cy)
                shader1.setLocalMatrix(matrix1)
                paint.shader = shader1

                paint.strokeWidth = strokePx * 2.4f
                paint.alpha = (0.24f * a * 255f).toInt().coerceIn(0, 255)
                canvas.drawRoundRect(left, top, right, bottom, radiusPx, radiusPx, paint)

                paint.strokeWidth = strokePx
                paint.alpha = (0.95f * a * 255f).toInt().coerceIn(0, 255)
                canvas.drawRoundRect(left, top, right, bottom, radiusPx, radiusPx, paint)

                matrix2.setRotate(-angle, cx, cy)
                shader2.setLocalMatrix(matrix2)
                paint.shader = shader2
                paint.alpha = (0.82f * a * 255f).toInt().coerceIn(0, 255)
                canvas.drawRoundRect(left, top, right, bottom, radiusPx, radiusPx, paint)
            }
        }
    )
}
