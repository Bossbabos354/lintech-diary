package ru.school28.diary

import android.app.AlertDialog
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutLinearInEasing
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material.icons.rounded.KeyboardArrowUp
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.compose.ui.platform.LocalLifecycleOwner
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import ru.school28.diary.api.DairyEntry
import ru.school28.diary.api.SubjectMarks
import ru.school28.diary.glass.AuroraBackground
import ru.school28.diary.glass.Glass
import ru.school28.diary.glass.GlassTabBar
import ru.school28.diary.glass.GlassTabItem
import ru.school28.diary.glass.GlassTopBar
import ru.school28.diary.glass.NewYearGarland
import ru.school28.diary.glass.NewYearSnow
import ru.school28.diary.glass.PullWordmark
import ru.school28.diary.ui.screens.CriticalSubjectsScreen
import ru.school28.diary.ui.screens.DairyScreen
import ru.school28.diary.ui.screens.DaySummaryScreen
import ru.school28.diary.ui.screens.EventsScreen
import ru.school28.diary.ui.screens.GoalSheet
import ru.school28.diary.ui.screens.GoalsScreen
import ru.school28.diary.ui.screens.HomeworkIntroOverlay
import ru.school28.diary.ui.screens.HomeworkTomorrowScreen
import ru.school28.diary.ui.screens.LessonSheet
import ru.school28.diary.ui.screens.MarksScreen
import ru.school28.diary.ui.screens.ScheduleScreen
import ru.school28.diary.ui.screens.SettingsScreen
import ru.school28.diary.ui.screens.SubjectMarksScreen

class MainActivity : ComponentActivity() {

    companion object {
        const val EXTRA_TAB = "extra_tab"
        const val EXTRA_CHECK_UPDATE = "extra_check_update"
    }

    private var updateChecked = false

    override fun onCreate(savedInstanceState: Bundle?) {
        when (Prefs.getTheme(this)) {
            Prefs.THEME_LIGHT, Prefs.THEME_ZHAN -> setTheme(R.style.Theme_SchoolDiary_Light)
            Prefs.THEME_DARK -> setTheme(R.style.Theme_SchoolDiary_Dark)
            else -> setTheme(R.style.Theme_SchoolDiary)
        }
        enableGlassEdgeToEdge()
        super.onCreate(savedInstanceState)

        if (Prefs.getStudentId(this) == -1) {
            finish()
            return
        }

        val initialTab = intent?.getIntExtra(EXTRA_TAB, 0) ?: 0
        val forceCheckUpdate = intent?.getBooleanExtra(EXTRA_CHECK_UPDATE, false) ?: false

        setContent {
            DiaryTheme {
                MainScreen(initialTab = initialTab, forceCheckUpdate = forceCheckUpdate)
            }
        }
    }

    @Composable
    fun MainScreen(initialTab: Int = 0, forceCheckUpdate: Boolean = false) {
        val ctx = LocalContext.current
        val colors = Glass.colors
        val lifecycleOwner = LocalLifecycleOwner.current
        val newYearEnabled = Prefs.isNewYearEnabled(ctx)

        var tab by remember { mutableIntStateOf(initialTab.coerceIn(0, 4)) }
        var settingsOpen by remember { mutableStateOf(initialTab == 5) }
        var unread by remember { mutableIntStateOf(0) }

        var expandedLesson by remember { mutableStateOf<DairyEntry?>(null) }
        var goalSubject by remember { mutableStateOf<SubjectMarks?>(null) }
        var goalPeriodKey by remember { mutableStateOf<String?>(null) }
        var goalsVersion by remember { mutableIntStateOf(0) }
        var showCritical by remember { mutableStateOf(false) }
        var showWeekly by remember { mutableStateOf(false) }
        var showDay by remember { mutableStateOf(false) }
        var focusEntry by remember { mutableStateOf<DairyEntry?>(null) }
        var focusVersion by remember { mutableIntStateOf(0) }
        var marksSubject by remember { mutableStateOf<SubjectMarks?>(null) }
        // Протяжка дневника: 0 — свёрнуто, 1 — обновление запущено.
        // Прогресс приходит покадрово из DairyScreen, своей анимации не нужно.
        var pullProgress by remember { mutableFloatStateOf(0f) }
        var homeworkOpen by remember { mutableStateOf(false) }
        var homeworkPull by remember { mutableFloatStateOf(0f) }
        var homeworkPullStep by remember { mutableIntStateOf(0) }
        var showHomeworkIntro by remember { mutableStateOf(false) }
        var introChecked by remember { mutableStateOf(false) }

        // Системная «назад» с экрана домашки возвращает к дневнику и не удаляет результат.
        BackHandler(enabled = homeworkOpen) { homeworkOpen = false }
        // Сохраняем состояние экранов (скролл, фильтры) между переключениями вкладок.
        val screenState = rememberSaveableStateHolder()

        DisposableEffect(lifecycleOwner) {
            val observer = LifecycleEventObserver { _, event ->
                if (event == Lifecycle.Event.ON_RESUME) {
                    unread = NotificationStore.unreadCount(ctx)
                }
            }
            lifecycleOwner.lifecycle.addObserver(observer)
            onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
        }

        Box(Modifier.fillMaxSize()) {
            AuroraBackground()

            Column(
                Modifier
                    .fillMaxSize()
                    .statusBarsPadding()
            ) {
                if (newYearEnabled) {
                    NewYearGarland(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(18.dp)
                    )
                }
                // Полоса, которая открывается, когда панель уезжает вниз.
                Box(
                    Modifier
                        .fillMaxWidth()
                        .height(96.dp * pullProgress)
                        .clipToBounds()
                ) {
                    PullWordmark(progress = pullProgress, modifier = Modifier.fillMaxSize())
                }
                GlassTopBar(
                    onSearch = {
                        startActivity(android.content.Intent(this@MainActivity, SearchActivity::class.java))
                    },
                    onNotifications = {
                        startActivity(android.content.Intent(this@MainActivity, NotificationsActivity::class.java))
                    },
                    onSettings = { settingsOpen = true },
                    unread = unread,
                )

                Box(Modifier.weight(1f)) {
                    AnimatedContent(
                        targetState = tab,
                        transitionSpec = {
                            val direction = if (targetState > initialState) 1 else -1
                            (
                                slideInHorizontally(
                                    spring(dampingRatio = 0.84f, stiffness = 320f)
                                ) { it / 6 * direction } +
                                    fadeIn(tween(220, easing = FastOutSlowInEasing)) +
                                    scaleIn(spring(dampingRatio = 0.84f, stiffness = 320f), initialScale = 0.97f)
                                ).togetherWith(
                                slideOutHorizontally(
                                    spring(dampingRatio = 0.92f, stiffness = 420f)
                                ) { -it / 9 * direction } +
                                    fadeOut(tween(170, easing = FastOutLinearInEasing)) +
                                    scaleOut(tween(240, easing = FastOutLinearInEasing), targetScale = 0.985f)
                            )
                        },
                        label = "tab",
                    ) { current ->
                        screenState.SaveableStateProvider(current) {
                            when (current) {
                                0 -> DairyScreen(
                                    activity = this@MainActivity,
                                    onLessonClick = { expandedLesson = it },
                                    onPull = { pullProgress = it },
                                    focusEntry = focusEntry,
                                    focusVersion = focusVersion,
                                    onFocusConsumed = { focusEntry = null },
                                    newYearEnabled = newYearEnabled,
                                    onReady = {
                                        if (!introChecked) {
                                            introChecked = true
                                            if (!Prefs.isHomeworkIntroSeen(ctx)) {
                                                lifecycleScope.launch {
                                                    delay(550)
                                                    showHomeworkIntro = true
                                                }
                                            }
                                        }
                                    },
                                )
                                1 -> ScheduleScreen(
                                    activity = this@MainActivity,
                                    onPull = { pullProgress = it },
                                )
                                2 -> MarksScreen(
                                    activity = this@MainActivity,
                                    onSubjectClick = { marksSubject = it },
                                    onOpenWeekly = { showWeekly = true },
                                    onOpenDay = { showDay = true },
                                    onPull = { pullProgress = it },
                                )
                                3 -> GoalsScreen(
                                    activity = this@MainActivity,
                                    refreshKey = goalsVersion,
                                    onGoalClick = { subject, periodKey ->
                                        goalPeriodKey = periodKey
                                        goalSubject = subject
                                    },
                                    onOpenCritical = { showCritical = true },
                                    onPull = { pullProgress = it },
                                )
                                else -> EventsScreen(
                                    activity = this@MainActivity,
                                    onPull = { pullProgress = it },
                                )
                            }
                        }
                    }
                }
            }

            AnimatedVisibility(
                visible = !settingsOpen && !homeworkOpen,
                enter = fadeIn(tween(200)),
                exit = fadeOut(tween(160)),
                modifier = Modifier.align(Alignment.BottomCenter),
            ) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.verticalGradient(
                                listOf(
                                    Color.Transparent,
                                    colors.background.copy(alpha = 0.88f),
                                    colors.background,
                                )
                            )
                        )
                        .navigationBarsPadding()
                        .padding(start = 16.dp, end = 16.dp, top = 34.dp, bottom = 10.dp)
                        .pointerInput(Unit) {
                            val thresholdPx = 140.dp.toPx()
                            detectVerticalDragGestures(
                                onDragStart = {
                                    homeworkPull = 0f
                                    homeworkPullStep = 0
                                },
                                onVerticalDrag = { change, dragAmount ->
                                    val next = (homeworkPull - dragAmount / thresholdPx).coerceIn(0f, 1f)
                                    val step = (next * 6f).toInt()
                                    if (next > homeworkPull && step > homeworkPullStep) {
                                        Haptics.light(ctx)
                                    }
                                    homeworkPullStep = step
                                    homeworkPull = next
                                    change.consume()
                                },
                                onDragEnd = {
                                    val open = homeworkPull >= 0.92f
                                    if (open) {
                                        Haptics.medium(ctx)
                                        homeworkOpen = true
                                    }
                                    homeworkPull = 0f
                                    homeworkPullStep = 0
                                },
                                onDragCancel = {
                                    homeworkPull = 0f
                                    homeworkPullStep = 0
                                },
                            )
                        }
                ) {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        AnimatedVisibility(
                            visible = homeworkPull > 0.02f,
                            enter = fadeIn(tween(120)),
                            exit = fadeOut(tween(120)),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.padding(bottom = 8.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.KeyboardArrowUp,
                                    contentDescription = null,
                                    tint = colors.accent,
                                    modifier = Modifier.size(18.dp),
                                )
                                Spacer(Modifier.width(4.dp))
                                Text(
                                    text = if (homeworkPull >= 0.92f) "Отпустите — открою домашку" else "Потяните вверх сильнее",
                                    color = colors.textSecondary,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold,
                                )
                            }
                        }
                        GlassTabBar(
                            items = listOf(
                                GlassTabItem("Дневник", Icons.Rounded.MenuBook),
                                GlassTabItem("Расписание", Icons.Rounded.CalendarMonth),
                                GlassTabItem("Оценки", Icons.Rounded.Grade),
                                GlassTabItem("Цели", Icons.Rounded.Flag),
                                GlassTabItem("События", Icons.Rounded.Event),
                            ),
                            selectedIndex = tab,
                            onSelect = { pullProgress = 0f; tab = it },
                            modifier = Modifier.graphicsLayer {
                                translationY = -homeworkPull * 22.dp.toPx()
                            },
                        )
                    }
                }
            }

            AnimatedVisibility(
                visible = settingsOpen,
                enter = screenEnter(),
                exit = screenExit(),
            ) {
                SettingsScreen(
                    activity = this@MainActivity,
                    onBack = { settingsOpen = false },
                    onCheckUpdate = { checkForUpdates(showIfNone = true) },
                )
            }

            AnimatedVisibility(
                visible = homeworkOpen,
                enter = screenEnter(),
                exit = screenExit(),
            ) {
                HomeworkTomorrowScreen(onBack = { homeworkOpen = false })
            }

            AnimatedVisibility(
                visible = showDay,
                enter = screenEnter(),
                exit = screenExit(),
            ) {
                DaySummaryScreen(
                    onBack = { showDay = false },
                    onOpenLessonDetails = { entry -> expandedLesson = entry },
                )
            }

            AnimatedVisibility(
                visible = showWeekly,
                enter = screenEnter(),
                exit = screenExit(),
            ) {
                ru.school28.diary.ui.screens.WeeklySummaryScreen(
                    onBack = { showWeekly = false },
                    onOpenLesson = { entry ->
                        showWeekly = false
                        focusEntry = entry
                        focusVersion++
                        tab = 0
                    },
                )
            }

            AnimatedVisibility(
                visible = showCritical,
                enter = screenEnter(),
                exit = screenExit(),
            ) {
                CriticalSubjectsScreen(
                    onBack = { showCritical = false },
                    onPick = { subject ->
                        showCritical = false
                        goalPeriodKey = "YEAR"
                        goalSubject = subject
                    },
                )
            }

            expandedLesson?.let { entry ->
                LessonSheet(entry = entry, onDismiss = { expandedLesson = null })
            }

            val subjectScreen = marksSubject
            var lastSubject by remember { mutableStateOf<SubjectMarks?>(null) }
            LaunchedEffect(subjectScreen) {
                if (subjectScreen != null) lastSubject = subjectScreen
            }
            AnimatedVisibility(
                visible = subjectScreen != null,
                enter = screenEnter(),
                exit = screenExit(),
            ) {
                lastSubject?.let { subject ->
                    Box(Modifier.fillMaxSize()) {
                        SubjectMarksScreen(
                            subject = subject,
                            onBack = { marksSubject = null },
                            onOpenGoal = { picked ->
                                marksSubject = null
                                goalPeriodKey = null
                                goalSubject = picked
                            },
                        )
                    }
                }
            }

            goalSubject?.let { subject ->
                GoalSheet(
                    subject = subject,
                    initialPeriodKey = goalPeriodKey,
                    onDismiss = {
                        goalSubject = null
                        goalPeriodKey = null
                        goalsVersion++
                    },
                )
            }

            AnimatedVisibility(
                visible = showHomeworkIntro &&
                    tab == 0 &&
                    !settingsOpen &&
                    !homeworkOpen &&
                    expandedLesson == null &&
                    goalSubject == null &&
                    !showWeekly &&
                    !showDay &&
                    !showCritical &&
                    marksSubject == null,
                enter = fadeIn(tween(260)) +
                    scaleIn(spring(dampingRatio = 0.78f, stiffness = 230f), initialScale = 0.86f),
                exit = fadeOut(tween(180)) +
                    scaleOut(tween(200, easing = FastOutLinearInEasing), targetScale = 0.94f),
                modifier = Modifier.fillMaxSize(),
            ) {
                HomeworkIntroOverlay(
                    onDismiss = {
                        Prefs.setHomeworkIntroSeen(ctx)
                        showHomeworkIntro = false
                    },
                    onTry = {
                        Prefs.setHomeworkIntroSeen(ctx)
                        showHomeworkIntro = false
                        Haptics.medium(ctx)
                        homeworkOpen = true
                    },
                )
            }

            if (newYearEnabled) {
                NewYearSnow(Modifier.fillMaxSize())
            }
        }

        LaunchedEffect(Unit) {
            unread = NotificationStore.unreadCount(ctx)
            if (forceCheckUpdate) {
                checkForUpdates(showIfNone = false, force = true)
            } else if (Prefs.isCheckUpdatesEnabled(this@MainActivity)) {
                checkForUpdates()
            }
        }
    }

    private fun checkForUpdates(showIfNone: Boolean = false, force: Boolean = false) {
        if (updateChecked && !showIfNone && !force) return
        updateChecked = true

        lifecycleScope.launch {
            val result = try {
                UpdateChecker.check()
            } catch (e: Exception) {
                UpdateChecker.CheckResult(null, e.message ?: "Неизвестная ошибка")
            }
            if (result.update != null) {
                showUpdateDialog(result.update)
            } else if (showIfNone) {
                val msg = result.error ?: "Обновлений нет. У вас актуальная версия"
                Toast.makeText(this@MainActivity, msg, Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun showUpdateDialog(update: UpdateInfo) {
        val message = buildString {
            append("Доступна новая версия: ")
            append(update.versionName)
            if (update.notes.isNotBlank()) {
                append("\n\nЧто нового:\n")
                append(update.notes)
            }
        }

        val dialog = AlertDialog.Builder(this)
            .setTitle("Обновление")
            .setMessage(message)
            .setPositiveButton("Обновить") { _, _ -> startDownload(update) }
            .setNegativeButton("Позже", null)
            .create()
        dialog.show()
    }

    private fun startDownload(update: UpdateInfo) {
        val progress = AlertDialog.Builder(this)
            .setTitle("Скачивание обновления")
            .setMessage("Загружаю версию ${update.versionName}...")
            .setCancelable(false)
            .create()
        progress.show()

        lifecycleScope.launch {
            try {
                val file = UpdateChecker.download(update.apkUrl, this@MainActivity)
                progress.dismiss()
                UpdateChecker.install(this@MainActivity, file)
            } catch (e: Exception) {
                progress.dismiss()
                Toast.makeText(this@MainActivity, "Не удалось скачать обновление: ${e.message}", Toast.LENGTH_LONG).show()
            }
        }
    }
}

/** Единый вход экрана: пружинный слайд справа, лёгкий масштаб и проявление. */
private fun screenEnter(): EnterTransition =
    slideInHorizontally(spring(dampingRatio = 0.86f, stiffness = 320f)) { it / 3 } +
        fadeIn(tween(220, easing = FastOutSlowInEasing)) +
        scaleIn(tween(340, easing = FastOutSlowInEasing), initialScale = 0.94f)

/** Выход экрана: короткий слайд, сжатие и затухание. */
private fun screenExit(): ExitTransition =
    slideOutHorizontally(spring(dampingRatio = 0.92f, stiffness = 380f)) { it / 4 } +
        fadeOut(tween(170, easing = FastOutLinearInEasing)) +
        scaleOut(tween(240, easing = FastOutLinearInEasing), targetScale = 0.97f)
