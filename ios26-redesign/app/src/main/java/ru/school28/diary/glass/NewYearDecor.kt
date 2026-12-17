package ru.school28.diary.glass

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AcUnit
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlin.math.PI
import kotlin.math.sin
import kotlin.random.Random

/** Подпись проекта, которую показываем в приложении и в веб-версии. */
const val PROJECT_CREDIT = "Сделано как проект · Яровиков Сергей 10Е"

/**
 * Лёгкий новогодний снег поверх экранов. Рисуем небольшим числом снежинок
 * через Canvas: состояние анимации читается только в фазе отрисовки.
 */
@Composable
fun NewYearSnow(modifier: Modifier = Modifier) {
    val colors = Glass.colors
    val flakes = remember {
        val rnd = Random(2027)
        List(36) {
            floatArrayOf(
                rnd.nextFloat(),
                rnd.nextFloat(),
                0.45f + rnd.nextFloat() * 0.6f,
                1.1f + rnd.nextFloat() * 2.1f,
                0.3f + rnd.nextFloat() * 0.9f,
                rnd.nextFloat() * 6.28f,
                rnd.nextFloat(),
            )
        }
    }
    val transition = rememberInfiniteTransition(label = "nySnow")
    val progress by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(18000, easing = LinearEasing)),
        label = "nySnowPhase",
    )
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val unit = 1.dp.toPx()
        val p = progress
        val baseColor = if (colors.isDark) Color.White else Color(0xFF6F8FE8)
        flakes.forEach { f ->
            val x0 = f[0]
            val y0 = f[1]
            val speed = f[2]
            val rad = f[3]
            val sway = f[4]
            val ph = f[5]
            val af = f[6]
            val t = (y0 + p * speed) % 1f
            val y = t * h
            val x = ((x0 + sin((p * 6.2832f * (0.6f + sway) + ph).toDouble()).toFloat() * 0.035f * sway + 1f) % 1f) * w
            val alpha = (0.18f + 0.5f * af) * if (colors.isDark) 1f else 0.75f
            if (rad > 2.4f) {
                drawCircle(
                    color = baseColor.copy(alpha = alpha * 0.25f),
                    radius = rad * unit * 2.2f,
                    center = Offset(x, y),
                )
            }
            drawCircle(
                color = baseColor.copy(alpha = alpha),
                radius = rad * unit,
                center = Offset(x, y),
            )
        }
    }
}

/** Праздничная гирлянда с лампочками над верхней панелью. */
@Composable
fun NewYearGarland(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "nyGarland")
    val twinkle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1200, easing = LinearEasing), RepeatMode.Reverse),
        label = "nyGarlandTwinkle",
    )
    val palette = remember {
        listOf(
            Color(0xFFFF5A6E),
            Color(0xFFFFC857),
            Color(0xFF5AD67D),
            Color(0xFF6FB5FF),
            Color(0xFFE68CFF),
        )
    }
    Canvas(modifier) {
        val w = size.width
        val h = size.height
        val count = 13
        val top = h * 0.12f
        val sag = h * 0.55f
        val pts = FloatArray(count * 2)
        for (i in 0 until count) {
            val t = i / (count - 1f)
            pts[i * 2] = t * w
            pts[i * 2 + 1] = top + sin(t * PI).toFloat() * sag
        }
        val wire = Color(0xFFFFD98A).copy(alpha = 0.55f)
        val wireWidth = 1.2.dp.toPx()
        for (i in 0 until count - 1) {
            drawLine(
                color = wire,
                start = Offset(pts[i * 2], pts[i * 2 + 1]),
                end = Offset(pts[(i + 1) * 2], pts[(i + 1) * 2 + 1]),
                strokeWidth = wireWidth,
                cap = StrokeCap.Round,
            )
        }
        val bulb = 3.1.dp.toPx()
        for (i in 0 until count) {
            val x = pts[i * 2]
            val y = pts[i * 2 + 1]
            val wave = 0.5f + 0.5f * sin((twinkle * 6.2832f + i * 1.3f).toDouble()).toFloat()
            val a = 0.55f + 0.45f * wave
            val col = palette[i % palette.size]
            drawCircle(color = col.copy(alpha = 0.16f * a), radius = bulb * 2.4f, center = Offset(x, y))
            drawCircle(color = col.copy(alpha = 0.88f * a), radius = bulb, center = Offset(x, y))
            drawCircle(color = Color.White.copy(alpha = 0.55f * a), radius = bulb * 0.34f, center = Offset(x, y + bulb * 0.2f))
        }
    }
}

/** Новогодний баннер для дневника. */
@Composable
fun NewYearBanner(modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(26.dp)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(
                Brush.linearGradient(
                    listOf(
                        Color(0xFFB8183A),
                        Color(0xFFE2483D),
                        Color(0xFFF2A93B),
                    )
                )
            )
    ) {
        Canvas(Modifier.matchParentSize()) {
            val w = size.width
            val h = size.height
            drawCircle(Color.White.copy(alpha = 0.10f), radius = h * 0.85f, center = Offset(w * 0.92f, h * 0.08f))
            drawCircle(Color.White.copy(alpha = 0.08f), radius = h * 0.58f, center = Offset(w * 0.68f, h * 0.98f))
            val dots = listOf(
                0.08f to 0.24f,
                0.20f to 0.74f,
                0.58f to 0.22f,
                0.84f to 0.72f,
                0.46f to 0.86f,
                0.94f to 0.34f,
            )
            val r = 1.8.dp.toPx()
            dots.forEach { (x, y) ->
                drawCircle(Color.White.copy(alpha = 0.4f), radius = r, center = Offset(w * x, h * y))
            }
        }
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.White.copy(alpha = 0.16f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.AcUnit,
                    contentDescription = null,
                    tint = Color.White,
                    modifier = Modifier.size(24.dp),
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(
                    text = "С Новым 2027 годом!",
                    color = Color.White,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = (-0.3).sp,
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = "Пусть новый год принесёт только пятёрки, а домашка делается легко.",
                    color = Color.White.copy(alpha = 0.92f),
                    fontSize = 12.sp,
                    lineHeight = 16.sp,
                )
            }
        }
    }
}
