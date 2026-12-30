package com.heerkirov.hedge.server.components.backend

import com.heerkirov.hedge.server.components.bus.EventBus
import com.heerkirov.hedge.server.events.BackgroundTaskChanged
import com.heerkirov.hedge.server.events.BackgroundTaskErrorChanged
import java.time.Instant
import java.util.ArrayDeque
import java.util.TreeSet
import java.util.concurrent.atomic.AtomicInteger

/**
 * 用于后台任务计数管理的总线模块。
 */
class TaskCounterModule(private val bus: EventBus) {
    val counters = TreeSet<Counter>()

    private val errors = ArrayDeque<BackgroundTaskError>()
    private var nextErrorId = 1

    fun cleanCompleted() {
        synchronized(counters) {
            counters.forEach { it.cleanCompleted() }
        }
    }

    /**
     * 记录一条后台任务错误。错误独立于进度计数保存，任务完成后仍然保留。
     */
    fun recordError(type: BackgroundTaskType, target: String, message: String) {
        synchronized(errors) {
            errors.addLast(BackgroundTaskError(nextErrorId++, type, Instant.now(), target, message, unread = true))
            while(errors.size > MAX_ERRORS) {
                errors.removeFirst()
            }
        }
        emitErrorChanged()
    }

    fun listErrors(): BackgroundTaskErrorSnapshot {
        synchronized(errors) {
            return BackgroundTaskErrorSnapshot(
                unreadCount = errors.count { it.unread },
                totalCount = errors.size,
                errors = errors.toList().asReversed()
            )
        }
    }

    fun clearErrors(type: BackgroundTaskType? = null) {
        synchronized(errors) {
            if(type == null) {
                errors.clear()
            }else{
                errors.removeAll { it.type == type }
            }
        }
        emitErrorChanged()
    }

    private fun emitErrorChanged() {
        val snapshot = listErrors()
        bus.emit(BackgroundTaskErrorChanged(snapshot.unreadCount, snapshot.totalCount))
    }

    fun counter(type: BackgroundTaskType): Counter {
        return Counter(type).also { counters.add(it) }
    }

    private fun eventToast(counter: Counter) {
        bus.emit(BackgroundTaskChanged(counter.type, counter.count, counter.totalCount))
    }

    inner class Counter(val type: BackgroundTaskType) : Comparable<Counter> {
        private val _count = AtomicInteger(0)
        private val _totalCount = AtomicInteger(0)

        val count: Int get() = _count.get()
        val totalCount: Int get() = _totalCount.get()

        fun addTotal(addTotalCount: Int) {
            _totalCount.addAndGet(addTotalCount)
            eventToast(this)
        }

        fun addCount(addCount: Int) {
            _count.addAndGet(addCount)
            eventToast(this)
        }

        fun cleanCompleted() {
            if(count >= totalCount) {
                _count.set(0)
                _totalCount.set(0)
            }
        }

        override fun compareTo(other: Counter): Int = type.compareTo(other.type)
    }
}

enum class BackgroundTaskType {
    FILE_ARCHIVE,
    FILE_GENERATE,
    FILE_MAINTENANCE,
    FIND_SIMILARITY,
    EXPORT_ILLUST_METADATA,
    EXPORT_BOOK_METADATA,
    EXPORT_ILLUST_BOOK_RELATION,
    EXPORT_ILLUST_FOLDER_RELATION
}

data class BackgroundTaskError(
    val id: Int,
    val type: BackgroundTaskType,
    val time: Instant,
    val target: String,
    val message: String,
    val unread: Boolean
)

data class BackgroundTaskErrorSnapshot(
    val unreadCount: Int,
    val totalCount: Int,
    val errors: List<BackgroundTaskError>
)

private const val MAX_ERRORS = 100