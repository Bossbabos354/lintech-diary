package ru.school28.diary.glass

import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/**
 * Единая протяжка «потяни вниз, чтобы обновить» — как в дневнике.
 *
 * Отслеживает жест у верхнего края списка, отдаёт прогресс 0..1 в [onPull]
 * (для полосы с логотипом) и вызывает [onRefresh], когда отпускают ниже порога.
 * Пока идёт загрузка ([loading]), полоса остаётся раскрытой, затем сворачивается.
 */
@Composable
fun rememberPullRefreshConnection(
    listState: LazyListState,
    loading: Boolean,
    onPull: (Float) -> Unit = {},
    onRefresh: () -> Unit,
): NestedScrollConnection {
    var pull by remember { mutableFloatStateOf(0f) }
    var refreshRequested by remember { mutableStateOf(false) }
    val pullStepPx = with(LocalDensity.current) { 120.dp.toPx() }
    val onPullState = rememberUpdatedState(onPull)
    val loadingState = rememberUpdatedState(loading)
    val onRefreshState = rememberUpdatedState(onRefresh)

    fun setPull(value: Float) {
        pull = value.coerceIn(0f, 1f)
        onPullState.value(pull)
    }

    val connection = remember {
        object : NestedScrollConnection {
            override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                if (source != NestedScrollSource.Drag || loadingState.value) return Offset.Zero
                if (listState.firstVisibleItemIndex > 0 || listState.firstVisibleItemScrollOffset > 0) {
                    return Offset.Zero
                }
                if (available.y <= 0f) return Offset.Zero
                setPull(pull + available.y / pullStepPx)
                return Offset(0f, available.y)
            }

            override fun onPostScroll(
                consumed: Offset,
                available: Offset,
                source: NestedScrollSource,
            ): Offset {
                if (source != NestedScrollSource.Drag || pull <= 0f) return Offset.Zero
                if (available.y >= 0f) return Offset.Zero
                setPull(pull + available.y / pullStepPx)
                return Offset(0f, available.y)
            }

            override suspend fun onPostFling(consumed: Velocity, available: Velocity): Velocity {
                if (pull > 0f) {
                    if (pull >= 0.95f) {
                        setPull(1f)
                        refreshRequested = true
                    } else {
                        setPull(0f)
                    }
                }
                return Velocity.Zero
            }
        }
    }

    LaunchedEffect(refreshRequested) {
        if (!refreshRequested) return@LaunchedEffect
        onRefreshState.value()
        // Ждём, пока экран начнёт и закончит загрузку, и только потом сворачиваем полосу.
        delay(150)
        while (loadingState.value) delay(60)
        delay(200)
        setPull(0f)
        refreshRequested = false
    }

    // Уходя с экрана, прячем полосу, чтобы она не осталась раскрытой на другом.
    DisposableEffect(Unit) {
        onDispose { onPullState.value(0f) }
    }

    return connection
}
