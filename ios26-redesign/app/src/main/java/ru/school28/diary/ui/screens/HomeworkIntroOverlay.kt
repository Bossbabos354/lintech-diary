package ru.school28.diary.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.KeyboardArrowUp
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import ru.school28.diary.Haptics
import ru.school28.diary.glass.AiEdgeGlow
import ru.school28.diary.glass.Glass
import ru.school28.diary.glass.GlassBadge
import ru.school28.diary.glass.GlassButton
import ru.school28.diary.glass.GlassButtonVariant
import ru.school28.diary.glass.GlassCard
import ru.school28.diary.glass.GlassIconBubble

/**
 * Анонс новой функции «Домашка на завтра».
 * Показывается один раз на экране дневника после загрузки данных.
 */
@Composable
fun HomeworkIntroOverlay(
    onDismiss: () -> Unit,
    onTry: () -> Unit,
) {
    val ctx = LocalContext.current
    val colors = Glass.colors
    BackHandler { onDismiss() }
    LaunchedEffect(Unit) { Haptics.light(ctx) }

    val cardShape = RoundedCornerShape(28.dp)
    Box(
        Modifier
            .fillMaxSize()
            .background(
                if (colors.isDark) Color.Black.copy(alpha = 0.68f)
                else colors.scrim.copy(alpha = 0.55f)
            )
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
            ) { onDismiss() },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            Modifier
                .fillMaxWidth()
                .padding(horizontal = 22.dp, vertical = 24.dp)
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                ) { /* поглощаем нажатия по карточке */ },
        ) {
            AiEdgeGlow(
                modifier = Modifier.matchParentSize(),
                cornerRadius = 32.dp,
                strokeWidth = 3.dp,
                inset = 0.dp,
            )
            Box(
                Modifier
                    .matchParentSize()
                    .padding(5.dp)
                    .clip(cardShape)
                    .background(
                        Brush.verticalGradient(
                            if (colors.isDark) {
                                listOf(Color(0xFF1C1E2C), Color(0xFF12131D))
                            } else {
                                listOf(Color(0xFFFFFFFF), Color(0xFFF4F5FC))
                            }
                        )
                    ),
            )
            GlassCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(5.dp),
                shape = cardShape,
                contentPadding = PaddingValues(horizontal = 20.dp, vertical = 18.dp),
            ) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .verticalScroll(rememberScrollState()),
                ) {
                    Row(
                        Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        GlassBadge("НОВОЕ", tint = colors.accent)
                        Spacer(Modifier.weight(1f))
                        Box(
                            Modifier
                                .size(30.dp)
                                .clip(CircleShape)
                                .background(colors.textTertiary.copy(alpha = 0.14f))
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null,
                                ) { onDismiss() },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Close,
                                contentDescription = "Закрыть",
                                tint = colors.textSecondary,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Text(
                        text = "Домашка на завтра",
                        color = colors.text,
                        fontSize = 25.sp,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = (-0.5).sp,
                    )
                    Spacer(Modifier.height(5.dp))
                    Text(
                        text = "Теперь уроки и задания на завтра — в один жест. Потяните нижний бар вверх, и приложение само соберёт всё, что задали.",
                        color = colors.textSecondary,
                        fontSize = 13.sp,
                        lineHeight = 19.sp,
                    )
                    Spacer(Modifier.height(14.dp))
                    PullUpIllustration()
                    Spacer(Modifier.height(14.dp))
                    IntroFeature(
                        icon = Icons.Rounded.CalendarMonth,
                        title = "Расписание на завтра",
                        subtitle = "Завтрашние уроки подтягиваются автоматически",
                    )
                    Spacer(Modifier.height(10.dp))
                    IntroFeature(
                        icon = Icons.Rounded.AutoAwesome,
                        title = "ИИ ищет домашку",
                        subtitle = "Последнее задание по каждому предмету за 60 дней",
                    )
                    Spacer(Modifier.height(10.dp))
                    IntroFeature(
                        icon = Icons.Rounded.CheckCircle,
                        title = "Галочки «сделано»",
                        subtitle = "Отмечайте выполненное — прогресс общий с дневником",
                    )
                    Spacer(Modifier.height(16.dp))
                    GlassButton(
                        text = "Попробовать",
                        onClick = onTry,
                        modifier = Modifier.fillMaxWidth(),
                        icon = Icons.Rounded.KeyboardArrowUp,
                    )
                    Spacer(Modifier.height(8.dp))
                    GlassButton(
                        text = "Позже",
                        onClick = onDismiss,
                        modifier = Modifier.fillMaxWidth(),
                        variant = GlassButtonVariant.Ghost,
                        height = 42.dp,
                    )
                }
            }
        }
    }
}

@Composable
private fun IntroFeature(
    icon: ImageVector,
    title: String,
    subtitle: String,
) {
    val colors = Glass.colors
    Row(verticalAlignment = Alignment.CenterVertically) {
        GlassIconBubble(
            icon = icon,
            tint = colors.accent,
            size = 38.dp,
            iconSize = 19.dp,
        )
        Spacer(Modifier.width(12.dp))
        Column {
            Text(
                text = title,
                color = colors.text,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold,
            )
            Text(
                text = subtitle,
                color = colors.textSecondary,
                fontSize = 12.sp,
                lineHeight = 16.sp,
            )
        }
    }
}

/** Мини-демо: нижний бар приподнимается, сверху появляются карточки завтрашних уроков. */
@Composable
private fun PullUpIllustration() {
    val colors = Glass.colors
    val transition = rememberInfiniteTransition(label = "pullDemo")
    val lift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            tween(durationMillis = 1200, easing = FastOutSlowInEasing),
            RepeatMode.Reverse,
        ),
        label = "pullLift",
    )
    val liftPx = with(LocalDensity.current) { 10.dp.toPx() }
    val shape = RoundedCornerShape(22.dp)

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(170.dp)
            .clip(shape)
            .background(
                Brush.linearGradient(
                    listOf(
                        colors.accent.copy(alpha = 0.20f),
                        colors.accentSecondary.copy(alpha = 0.13f),
                        colors.accentThird.copy(alpha = 0.16f),
                    )
                )
            ),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = 12.dp)
                .fillMaxWidth(0.68f)
                .graphicsLayer {
                    alpha = 0.55f + 0.45f * lift
                    translationY = (1f - lift) * (liftPx * 0.6f)
                },
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            MiniPreviewRow(
                icon = Icons.Rounded.CalendarMonth,
                text = "Завтра · 6 уроков",
            )
            MiniPreviewRow(
                icon = Icons.Rounded.AutoAwesome,
                text = "Домашка найдена",
            )
        }
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.graphicsLayer { alpha = 0.35f + 0.65f * lift },
            ) {
                Icon(
                    imageVector = Icons.Rounded.KeyboardArrowUp,
                    contentDescription = null,
                    tint = colors.accent,
                    modifier = Modifier.size(16.dp),
                )
                Spacer(Modifier.width(3.dp))
                Text(
                    text = "Потяните бар вверх",
                    color = colors.accent,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier
                    .graphicsLayer { translationY = -lift * liftPx }
                    .clip(RoundedCornerShape(18.dp))
                    .background(colors.tabBarFill)
                    .border(
                        width = 1.dp,
                        brush = Brush.verticalGradient(
                            listOf(colors.glassBorderTop, colors.glassBorderBottom),
                        ),
                        shape = RoundedCornerShape(18.dp),
                    )
                    .padding(horizontal = 14.dp, vertical = 9.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                repeat(5) { index ->
                    val dotColor = if (index == 0) {
                        Brush.linearGradient(listOf(colors.accent, colors.accentSecondary))
                    } else {
                        Brush.linearGradient(
                            listOf(
                                colors.textTertiary.copy(alpha = 0.55f),
                                colors.textTertiary.copy(alpha = 0.35f),
                            )
                        )
                    }
                    Box(
                        Modifier
                            .size(if (index == 0) 20.dp else 16.dp)
                            .clip(CircleShape)
                            .background(dotColor),
                    )
                }
            }
        }
    }
}

@Composable
private fun MiniPreviewRow(
    icon: ImageVector,
    text: String,
) {
    val colors = Glass.colors
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(colors.glassStrong.copy(alpha = if (colors.isDark) 0.14f else 0.72f))
            .padding(horizontal = 10.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = colors.accent,
            modifier = Modifier.size(14.dp),
        )
        Spacer(Modifier.width(7.dp))
        Text(
            text = text,
            color = colors.text,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold,
        )
    }
}
