package ru.school28.diary.ui

import android.content.Context
import com.google.gson.Gson
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import ru.school28.diary.Prefs
import ru.school28.diary.api.ApiClient
import ru.school28.diary.api.DairyEntry
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** Один урок завтрашнего расписания с найденной домашкой (или пометкой «нет задания»). */
data class TomorrowHomeworkItem(
    val lessonNumber: Int = 0,
    val subject: String = "",
    val teacher: String? = null,
    val room: String? = null,
    val start: String? = null,
    val end: String? = null,
    val homework: String = "",
    val found: Boolean = false,
    val givenDateMillis: Long = 0L,
    /** Ключ HomeworkChecklist урока-источника: общая галочка с дневником. */
    val sourceKey: String? = null,
)

/** Сохранённый результат «Выполнить обработку». Сбрасывается на следующий день. */
data class TomorrowHomeworkData(
    val forDate: String = "",
    val computedAt: Long = 0L,
    val className: String = "",
    val items: List<TomorrowHomeworkItem> = emptyList(),
    val noLessons: Boolean = false,
)

object HomeworkTomorrowStore {
    private val gson = Gson()
    /** Насколько глубоко ищем последнюю домашку по предмету. */
    const val SEARCH_DAYS = 60

    private fun dayFormat() = SimpleDateFormat("yyyy-MM-dd", Locale.US)

    private fun startOfDay(date: Date): Date = Calendar.getInstance().apply {
        time = date
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
    }.time

    fun tomorrowStart(now: Date = Date()): Date = Calendar.getInstance().apply {
        time = now
        add(Calendar.DAY_OF_YEAR, 1)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
    }.time

    fun dateKey(date: Date): String = dayFormat().format(date)

    fun tomorrowKey(now: Date = Date()): String = dateKey(tomorrowStart(now))

    /**
     * Загружает сохранённую обработку, только если она сделана для завтрашнего дня:
     * на следующий день результат считается устаревшим и сбрасывается.
     */
    fun load(ctx: Context): TomorrowHomeworkData? {
        val raw = Prefs.getHomeworkTomorrow(ctx) ?: return null
        val data = try {
            gson.fromJson(raw, TomorrowHomeworkData::class.java)
        } catch (e: Exception) {
            null
        } ?: return null
        if (data.forDate != tomorrowKey()) return null
        return data
    }

    fun save(ctx: Context, data: TomorrowHomeworkData) {
        Prefs.setHomeworkTomorrow(ctx, gson.toJson(data))
    }

    /** Удаляет сохранённый результат обработки (выход из режима). */
    fun clear(ctx: Context) {
        Prefs.setHomeworkTomorrow(ctx, null)
    }

    private fun normalizeSubject(raw: String): String =
        raw.lowercase(Locale("ru"))
            .replace('ё', 'е')
            .replace(Regex("\\s+"), " ")
            .trim()

    private fun dayKeyOf(date: Date): String? {
        val dow = Calendar.getInstance().apply { time = date }.get(Calendar.DAY_OF_WEEK)
        return when (dow) {
            Calendar.MONDAY -> "mon"
            Calendar.TUESDAY -> "tue"
            Calendar.WEDNESDAY -> "wed"
            Calendar.THURSDAY -> "thu"
            Calendar.FRIDAY -> "fri"
            Calendar.SATURDAY -> "sat"
            else -> null
        }
    }

    /**
     * Обработка «Домашка на завтра»:
     * 1. Берёт расписание выбранного класса на завтрашний день.
     * 2. Загружает дневник за последние 60 дней (по неделям).
     * 3. Для каждого предмета находит последний урок с непустой домашкой.
     * 4. Возвращает список уроков на завтра с найденной домашкой либо «нет задания».
     */
    suspend fun process(ctx: Context): TomorrowHomeworkData = withContext(Dispatchers.IO) {
        val now = Date()
        val tomorrow = tomorrowStart(now)
        val forDate = dateKey(tomorrow)

        val schedule = ApiClient.getSchedule()
            ?: throw IllegalStateException("Расписание недоступно")

        var className = Prefs.getSelectedClass(ctx)
        if (className.isNullOrBlank() || !schedule.classes.contains(className)) {
            className = schedule.classes.firstOrNull()
                ?: throw IllegalStateException("Класс не выбран")
            Prefs.setSelectedClass(ctx, className)
        }

        val dayKey = dayKeyOf(tomorrow)
        val lessons = if (dayKey == null) emptyList() else schedule.lessonsFor(className, dayKey)
        val bells = if (dayKey == null) emptyList() else schedule.bellsFor(dayKey)
        if (lessons.isEmpty()) {
            return@withContext TomorrowHomeworkData(
                forDate = forDate,
                computedAt = now.time,
                className = className,
                items = emptyList(),
                noLessons = true,
            )
        }

        val studentId = Prefs.getStudentId(ctx)
        if (studentId == -1) throw IllegalStateException("Нужно войти в аккаунт")
        val uchYear = Prefs.getUchYear(ctx)
        var classId = Prefs.getClassId(ctx)
        if (classId == -1) {
            classId = ApiClient.getStudentClass(studentId, uchYear)
            Prefs.setClassId(ctx, classId)
        }
        if (classId == -1) throw IllegalStateException("Не удалось определить класс")

        val cutoff = Calendar.getInstance().apply {
            time = now
            add(Calendar.DAY_OF_YEAR, -SEARCH_DAYS)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }.time

        // Недели с понедельника недели отсечки по текущую неделю.
        val weeks = mutableListOf<Pair<Date, Date>>()
        val startCal = Calendar.getInstance().apply { time = cutoff }
        val dowCut = startCal.get(Calendar.DAY_OF_WEEK)
        val shift = if (dowCut == Calendar.SUNDAY) -6 else Calendar.MONDAY - dowCut
        startCal.add(Calendar.DAY_OF_YEAR, shift)
        val cur = Calendar.getInstance().apply { time = startCal.time }
        while (cur.time <= now) {
            val mon = startOfDay(cur.time)
            val sun = Calendar.getInstance().apply {
                time = mon
                add(Calendar.DAY_OF_YEAR, 6)
                set(Calendar.HOUR_OF_DAY, 23)
                set(Calendar.MINUTE, 59)
                set(Calendar.SECOND, 59)
                set(Calendar.MILLISECOND, 999)
            }.time
            weeks.add(mon to sun)
            cur.add(Calendar.DAY_OF_YEAR, 7)
        }

        val entries = mutableListOf<DairyEntry>()
        var okWeeks = 0
        var lastError: Exception? = null
        weeks.chunked(3).forEach { chunk ->
            val part = coroutineScope {
                chunk.map { (from, to) ->
                    async {
                        try {
                            val list = ApiClient.getDairy(classId, studentId, from, to)
                            okWeeks++
                            list
                        } catch (e: Exception) {
                            lastError = e
                            emptyList()
                        }
                    }
                }.awaitAll()
            }
            part.forEach { entries.addAll(it) }
        }
        if (weeks.isNotEmpty() && okWeeks == 0) {
            throw IllegalStateException(lastError?.message ?: "Не удалось загрузить дневник")
        }

        val withHomework = entries.filter {
            it.homework.isNotBlank() &&
                it.date.time >= cutoff.time &&
                it.date.time <= now.time
        }
        val bySubject = withHomework.groupBy { normalizeSubject(it.subjectName) }

        val items = lessons.map { lesson ->
            val bell = bells.firstOrNull { it.n == lesson.n }
            val norm = normalizeSubject(lesson.subject)
            var candidates = bySubject[norm].orEmpty()
            if (candidates.isEmpty() && norm.length >= 3) {
                candidates = withHomework.filter {
                    val n2 = normalizeSubject(it.subjectName)
                    n2.contains(norm) || norm.contains(n2)
                }
            }
            val best = candidates.maxWithOrNull(
                compareBy<DairyEntry> { it.date.time }.thenBy { it.lessonNumber }
            )
            if (best != null) {
                TomorrowHomeworkItem(
                    lessonNumber = lesson.n,
                    subject = lesson.subject,
                    teacher = lesson.teacher,
                    room = lesson.room,
                    start = bell?.start,
                    end = bell?.end,
                    homework = best.homework,
                    found = true,
                    givenDateMillis = best.date.time,
                    sourceKey = HomeworkChecklist.keyOf(best),
                )
            } else {
                TomorrowHomeworkItem(
                    lessonNumber = lesson.n,
                    subject = lesson.subject,
                    teacher = lesson.teacher,
                    room = lesson.room,
                    start = bell?.start,
                    end = bell?.end,
                    found = false,
                )
            }
        }

        TomorrowHomeworkData(
            forDate = forDate,
            computedAt = now.time,
            className = className,
            items = items,
            noLessons = false,
        )
    }
}
