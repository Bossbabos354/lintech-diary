package ru.school28.diary

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * Единая тактильная отдача: лёгкая на навигацию, средняя на действия,
 * двойная на ошибку. Уважает переключатель «Тактильная отдача» в настройках.
 */
object Haptics {
    fun light(context: Context) = buzz(context, longArrayOf(0, 8))

    fun medium(context: Context) = buzz(context, longArrayOf(0, 18))

    fun error(context: Context) = buzz(context, longArrayOf(0, 30, 70, 30))

    private fun buzz(context: Context, pattern: LongArray) {
        if (!Prefs.isHapticsOn(context)) return
        val vibrator = if (Build.VERSION.SDK_INT >= 31) {
            val manager = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        } ?: return
        if (!vibrator.hasVibrator()) return
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                val effect = VibrationEffect.createWaveform(pattern, -1)
                vibrator.vibrate(effect)
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(pattern, -1)
            }
        } catch (_: Exception) {
            // Вибратор может быть занят или отключён системой — молча пропускаем.
        }
    }
}
