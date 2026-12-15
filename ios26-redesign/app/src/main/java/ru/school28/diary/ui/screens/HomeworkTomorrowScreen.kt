package ru.school28.diary.ui.screens

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.EventBusy
import androidx.compose.material.icons.rounded.Logout
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import ru.school28.diary.Haptics
import ru.school28.diary.Prefs
import ru.school28.diary.glass.Glass
import ru.school28.diary.glass.GlassBadge
import ru.school28.diary.glass.GlassButton
import ru.school28.diary.glass.GlassButtonVariant
import ru.school28.diary.glass.GlassCard
import ru.school28.diary.glass.GlassEmptyState
import ru.school28.diary.glass.GlassErrorState
import ru.school28.diary.glass.GlassScreenScaffold
import ru.school28.diary.glass.GlassSpinner
import ru.school28.diary.glass.SectionLabel
import ru.school28.diary.ui.HomeworkChecklist
import ru.school28.diary.ui.HomeworkTomorrowStore
import ru.school28.diary.ui.TomorrowHomeworkData
import ru.school28.diary.ui.TomorrowHomeworkItem
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * Экран «Домашка на завтра».
 *
 * Показывает все уроки завтрашнего расписания и последнюю домашку по каждому предмету
 * за 60 дней. Поиск запускается только кнопкой «Выполнить обработку» (или сам,
 * если в настройках включён «Автоматический сбор домашки» и результата на завтра ещё нет).
 * Результат хранится до следующего дня.
 */
@Composable
fun HomeworkTomorrowScreen(onBack: () -> Unit) {
    val ctx = LocalContext.current
    val colors = Glass.colors
    val scope = rememberCoroutineScope()

    var data by remember { mutableStateOf(HomeworkTomorrowStore.load(ctx)) }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var doneVersion by remember { mutableIntStateOf(0) }
    var stageIndex by remember { mutableIntStateOf(0) }

    val aiStages = remember {
        listOf(
            "Запускаю ИИ-анализ…",
            "Читаю расписание на завтра…",
            "Изучаю дневник за последние ${HomeworkTomorrowStore.SEARCH_DAYS} дней…",
            "Сопоставляю предметы и задания…",
            "Собираю домашку в список…",
        )
    }
    // Немного «делаем вид»: ИИ-поиск занимает хотя бы пару секунд, чтобы было видно анимацию.
    val minAiDurationMs = 5200L

    val exitMode: () -> Unit = {
        HomeworkTomorrowStore.clear(ctx)
        onBack()
    }

    val tomorrowLabel = remember {
        val c = Calendar.getInstance().apply { add(Calendar.DAY_OF_YEAR, 1) }
        SimpleDateFormat("EEEE, d MMMM", Locale("ru")).format(c.time)
            .replaceFirstChar { if (it.isLowerCase()) it.titlecase(Locale("ru")) else it.toString() }
    }
    val computedFmt = remember { SimpleDateFormat("HH:mm", Locale("ru")) }

    fun runProcess() {
        if (loading) return
        loading = true
        error = null
        stageIndex = 0
        Haptics.medium(ctx)
        scope.launch {
            val started = System.currentTimeMillis()
            val stageJob = launch {
                var i = 0
                while (isActive) {
                    delay(950)
                    if (i < aiStages.lastIndex) {
                        i++
                        stageIndex = i
                    }
                }
            }
            try {
                val result = HomeworkTomorrowStore.process(ctx)
                val elapsed = System.currentTimeMillis() - started
                if (elapsed < minAiDurationMs) delay(minAiDurationMs - elapsed)
                HomeworkTomorrowStore.save(ctx, result)
                data = result
                Haptics.medium(ctx)
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                val elapsed = System.currentTimeMillis() - started
                if (elapsed < minAiDurationMs) delay(minAiDurationMs - elapsed)
                error = e.message ?: "Не удалось выполнить обработку"
                Haptics.error(ctx)
            } finally {
                stageJob.cancel()
                loading = false
            }
        }
    }

    LaunchedEffect(Unit) {
        if (data == null && Prefs.isHomeworkAuto(ctx)) {
            runProcess()
        }
    }

    Box(Modifier.fillMaxSize()) {
        GlassScreenScaffold(
            title = "Домашка на завтра",
            subtitle = tomorrowLabel + (data?.className?.takeIf { it.isNotBlank() }?.let { " · класс $it" } ?: ""),
            onBack = onBack,
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 32.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                item(key = "process") {
                    Column {
                        GlassButton(
                            text = if (loading) "ИИ собирает домашку…" else "Выполнить обработку",
                            onClick = { runProcess() },
                            modifier = Modifier.fillMaxWidth(),
                            icon = Icons.Rounded.DoneAll,
                            enabled = !loading,
                            loading = loading,
                        )
                        Spacer(Modifier.height(6.dp))
                        Text(
                            text = if (Prefs.isHomeworkAuto(ctx)) {
                                "Автосбор включён: обработка запускается сама при открытии экрана"
                            } else {
                                "ИИ берёт расписание на завтра и ищет последнюю домашку по каждому предмету за 60 дней"
                            },
                            color = colors.textTertiary,
                            fontSize = 11.sp,
                        )
                    }
                }

                if (error != null) {
                    item(key = "error") {
                        GlassCard {
                            GlassErrorState(message = error, onRetry = { runProcess() })
                        }
                    }
                }

                val current = data
                when {
                    loading -> {
                        item(key = "loading") {
                            AiSearchCard(
                                stageIndex = stageIndex,
                                totalStages = aiStages.size,
                                stageText = aiStages[stageIndex.coerceIn(0, aiStages.lastIndex)],
                            )
                        }
                    }

                    current == null && error == null -> {
                        item(key = "empty") {
                            GlassCard {
                                GlassEmptyState(
                                    icon = Icons.Rounded.MenuBook,
                                    title = "Обработка ещё не запускалась",
                                    message = "Нажмите «Выполнить обработку» — приложение возьмёт расписание на завтра и найдёт последнюю домашку по каждому предмету за последние 60 дней.",
                                )
                            }
                        }
                    }

                    current != null && (current.noLessons || current.items.isEmpty()) -> {
                        item(key = "noLessons") {
                            GlassCard {
                                GlassEmptyState(
                                    icon = Icons.Rounded.EventBusy,
                                    title = "На завтра уроков нет",
                                    message = "В расписании на завтра пусто — домашка не задана.",
                                )
                            }
                        }
                    }

                    current != null -> {
                        val foundCount = current.items.count { it.found }
                        item(key = "stats") {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                GlassBadge("$foundCount из ${current.items.size} с домашкой", tint = colors.accent)
                                Spacer(Modifier.weight(1f))
                                if (current.computedAt > 0L) {
                                    Text(
                                        text = "обработано в " + computedFmt.format(Date(current.computedAt)),
                                        color = colors.textTertiary,
                                        fontSize = 10.sp,
                                    )
                                }
                            }
                        }
                        item(key = "label") {
                            SectionLabel("Уроки на завтра")
                        }
                        items(
                            current.items,
                            key = { "${it.lessonNumber}_${it.subject}" },
                        ) { item ->
                            TomorrowLessonCard(
                                item = item,
                                doneVersion = doneVersion,
                                onToggleDone = { doneVersion++ },
                            )
                        }
                    }
                }

                item(key = "exit") {
                    Spacer(Modifier.height(2.dp))
                    GlassButton(
                        text = "Выйти из этого режима",
                        onClick = exitMode,
                        modifier = Modifier.fillMaxWidth(),
                        variant = GlassButtonVariant.Tinted,
                        icon = Icons.Rounded.Logout,
                    )
                    Text(
                        text = "Выход из режима удаляет результат обработки",
                        color = colors.textTertiary,
                        fontSize = 10.sp,
                        modifier = Modifier.padding(top = 6.dp),
                    )
                }
            }
        }
        AnimatedOpenFrame(Modifier.matchParentSize())
        if (loading) AiEdgeGlow(Modifier.matchParentSize())
    }
}

@Composable
private fun TomorrowLessonCard(
    item: TomorrowHomeworkItem,
    doneVersion: Int,
    onToggleDone: () -> Unit,
) {
    val ctx = LocalContext.current
    val colors = Glass.colors
    val key = item.sourceKey
    val done = remember(key, doneVersion) {
        if (key != null) HomeworkChecklist.isDone(ctx, key) else false
    }
    val givenFmt = remember { SimpleDateFormat("d MMMM", Locale("ru")) }

    GlassCard(elevated = false, contentPadding = PaddingValues(14.dp)) {
        Row(verticalAlignment = Alignment.Top) {
            Box(
                Modifier
                    .size(44.dp)
                    .clip(RoundedCornerShape(15.dp))
                    .background(
                        if (item.found) colors.accent.copy(alpha = 0.16f)
                        else colors.textTertiary.copy(alpha = 0.1f)
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = item.lessonNumber.toString(),
                    color = if (item.found) colors.accent else colors.textSecondary,
                    fontSize = 18.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
            }
            Spacer(Modifier.width(11.dp))
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = item.subject,
                        color = colors.text,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.weight(1f, fill = false),
                    )
                    if (item.start != null) {
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = listOfNotNull(item.start, item.end).joinToString("–"),
                            color = colors.textTertiary,
                            fontSize = 10.sp,
                        )
                    }
                }
                val meta = listOfNotNull(
                    item.teacher?.takeIf { it.isNotBlank() },
                    item.room?.takeIf { it.isNotBlank() }?.let { "каб. $it" },
                ).joinToString(" · ")
                if (meta.isNotBlank()) {
                    Text(
                        text = meta,
                        color = colors.textSecondary,
                        fontSize = 11.sp,
                        maxLines = 1,
                    )
                }
                Spacer(Modifier.height(6.dp))
                if (item.found) {
                    Text(
                        text = item.homework,
                        color = colors.text,
                        fontSize = 13.sp,
                        lineHeight = 18.sp,
                    )
                    if (item.givenDateMillis > 0L) {
                        Text(
                            text = "задано " + givenFmt.format(Date(item.givenDateMillis)),
                            color = colors.textTertiary,
                            fontSize = 10.sp,
                            modifier = Modifier.padding(top = 4.dp),
                        )
                    }
                } else {
                    Text(
                        text = "нет задания",
                        color = colors.textTertiary,
                        fontSize = 12.sp,
                        fontStyle = FontStyle.Italic,
                    )
                }
            }
            if (item.found && key != null) {
                Spacer(Modifier.width(8.dp))
                HomeworkDoneCheck(checked = done) {
                    HomeworkChecklist.toggleKey(ctx, key)
                    onToggleDone()
                }
            }
        }
    }
}

@Composable
private fun HomeworkDoneCheck(checked: Boolean, onToggle: () -> Unit) {
    val ctx = LocalContext.current
    val colors = Glass.colors
    val scale by animateFloatAsState(
        targetValue = if (checked) 1f else 0.92f,
        animationSpec = spring(dampingRatio = 0.45f, stiffness = 420f),
        label = "hwCheckScale",
    )
    val bg by animateColorAsState(
        targetValue = if (checked) colors.accent.copy(alpha = 0.18f) else colors.textTertiary.copy(alpha = 0.08f),
        animationSpec = tween(220),
        label = "hwCheckBg",
    )
    val fg by animateColorAsState(
        targetValue = if (checked) colors.accent else colors.textTertiary.copy(alpha = 0.55f),
        animationSpec = tween(220),
        label = "hwCheckFg",
    )
    Box(
        Modifier
            .size(38.dp)
            .clip(RoundedCornerShape(13.dp))
            .background(bg)
            .clickable {
                Haptics.medium(ctx)
                onToggle()
            },
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = Icons.Rounded.Check,
            contentDescription = if (checked) "Домашка сделана" else "Отметить домашку",
            tint = fg,
            modifier = Modifier
                .size(19.dp)
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                },
        )
    }
}

/**
 * Красивый светящийся контур вокруг экрана при открытии: бегущий блик
 * по периметру и мягкое свечение, которые гаснут через пару секунд.
 */
@Composable
private fun AnimatedOpenFrame(modifier: Modifier = Modifier) {
    val colors = Glass.colors
    val sweep = remember { Animatable(0f) }
    val alpha = remember { Animatable(1f) }
    LaunchedEffect(Unit) {
        launch { sweep.animateTo(1f, animationSpec = tween(2200, easing = LinearEasing)) }
        delay(1900)
        alpha.animateTo(0f, animationSpec = tween(500))
    }
    Canvas(modifier) {
        val a = alpha.value
        if (a <= 0.01f) return@Canvas
        val w = size.width
        val h = size.height
        val inset = 4.dp.toPx()
        val stroke = 4.dp.toPx()
        val radius = CornerRadius(34.dp.toPx(), 34.dp.toPx())
        val p = sweep.value
        val brush = Brush.linearGradient(
            colors = listOf(
                Color.Transparent,
                colors.accent,
                colors.accentSecondary,
                colors.success,
                Color.Transparent,
            ),
            start = Offset(-w + p * (w * 2.4f), 0f),
            end = Offset(p * (w * 2.4f), h),
        )
        drawRoundRect(
            color = colors.accent.copy(alpha = 0.22f),
            topLeft = Offset(inset, inset),
            size = Size(w - inset * 2, h - inset * 2),
            cornerRadius = radius,
            style = Stroke(width = stroke * 2.2f),
            alpha = 0.22f * a,
        )
        drawRoundRect(
            brush = brush,
            topLeft = Offset(inset, inset),
            size = Size(w - inset * 2, h - inset * 2),
            cornerRadius = radius,
            style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round),
            alpha = a,
        )
    }
}


/** Карточка «ИИ собирает домашку» на время поиска: стадии, прогресс. */
@Composable
private fun AiSearchCard(stageIndex: Int, totalStages: Int, stageText: String) {
    val colors = Glass.colors
    val progress by animateFloatAsState(
        targetValue = ((stageIndex + 1).toFloat() / totalStages.coerceAtLeast(1)).coerceIn(0.08f, 1f),
        animationSpec = tween(500),
        label = "aiProgress",
    )
    GlassCard(tint = colors.accent, contentPadding = PaddingValues(18.dp)) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            GlassBadge("ИИ-сбор домашки", tint = colors.accent)
            Spacer(Modifier.height(10.dp))
            Text(
                text = "ИИ собирает домашку",
                color = colors.text,
                fontSize = 19.sp,
                fontWeight = FontWeight.ExtraBold,
                letterSpacing = (-0.3).sp,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                text = stageText,
                color = colors.accent,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
                textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(14.dp))
            Box(
                Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(RoundedCornerShape(3.dp))
                    .background(colors.textTertiary.copy(alpha = 0.16f)),
            ) {
                Box(
                    Modifier
                        .fillMaxWidth(progress)
                        .height(6.dp)
                        .clip(RoundedCornerShape(3.dp))
                        .background(
                            Brush.linearGradient(
                                listOf(colors.accent, colors.accentSecondary, colors.success),
                            )
                        ),
                )
            }
            Spacer(Modifier.height(10.dp))
            Text(
                text = "Анализирую расписание и дневник — это займёт пару секунд",
                color = colors.textTertiary,
                fontSize = 11.sp,
                textAlign = TextAlign.Center,
            )
        }
    }
}

/**
 * Свечение по краям экрана во время ИИ-поиска (в духе Apple Intelligence):
 * по периметру бегут два разноцветных блика в противоположных направлениях.
 */
@Composable
private fun AiEdgeGlow(modifier: Modifier = Modifier) {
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
        val inset = 4.dp.toPx()
        val stroke = 5.dp.toPx()
        val radius = CornerRadius(34.dp.toPx(), 34.dp.toPx())
        val rectSize = Size(w - inset * 2, h - inset * 2)
        val topLeft = Offset(inset, inset)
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
