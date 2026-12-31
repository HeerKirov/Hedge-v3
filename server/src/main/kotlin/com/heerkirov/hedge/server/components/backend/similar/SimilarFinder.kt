package com.heerkirov.hedge.server.components.backend.similar

import com.heerkirov.hedge.server.components.appdata.AppDataManager
import com.heerkirov.hedge.server.components.backend.TaskCounterModule
import com.heerkirov.hedge.server.components.backend.BackgroundTaskType
import com.heerkirov.hedge.server.components.bus.EventBus
import com.heerkirov.hedge.server.components.database.DataRepository
import com.heerkirov.hedge.server.components.database.transaction
import com.heerkirov.hedge.server.components.status.AppStatusDriver
import com.heerkirov.hedge.server.dao.FindSimilarIgnores
import com.heerkirov.hedge.server.dao.FindSimilarTasks
import com.heerkirov.hedge.server.enums.AppLoadStatus
import com.heerkirov.hedge.server.enums.IllustType
import com.heerkirov.hedge.server.events.IllustDeleted
import com.heerkirov.hedge.server.events.PackagedBusEvent
import com.heerkirov.hedge.server.exceptions.NotFound
import com.heerkirov.hedge.server.exceptions.be
import com.heerkirov.hedge.server.library.framework.Component
import com.heerkirov.hedge.server.model.FindSimilarIgnored
import com.heerkirov.hedge.server.model.FindSimilarTask
import com.heerkirov.hedge.server.utils.tools.ControlledLoopThread
import org.ktorm.dsl.*
import org.ktorm.entity.count
import org.ktorm.entity.firstOrNull
import org.ktorm.entity.sequenceOf
import org.slf4j.LoggerFactory
import java.sql.SQLException
import java.time.Instant

/**
 * 处理相似项查找的后台任务。它从task表读取任务，并将确切结果写入result表。
 */
interface SimilarFinder : Component {
    fun add(selector: FindSimilarTask.TaskSelector, config: FindSimilarTask.TaskConfig? = null): Int

    fun delete(id: Int)

    fun addQuickFind(selector: QuickFindSelector): Int

    fun getQuickFind(id: Int): QuickFinderResult?

    fun castQuickFindToTask(id: Int): Int?
}

class SimilarFinderImpl(private val appStatus: AppStatusDriver,
                        private val appdata: AppDataManager,
                        private val data: DataRepository,
                        bus: EventBus, taskCounter: TaskCounterModule) : SimilarFinder {
    private val counter = taskCounter.counter(BackgroundTaskType.FIND_SIMILARITY)
    private val workerThread = SimilarFinderWorkThread(data, bus, counter)
    private val quickFinder = QuickFinder(data, bus)

    init {
        bus.on(IllustDeleted::class, ::processIgnoredDeleted)
    }

    override fun load() {
        if(appStatus.status == AppLoadStatus.READY) {
            val recordCount = data.db.sequenceOf(FindSimilarTasks).count()
            if(recordCount > 0) {
                counter.addTotal(recordCount)
                workerThread.start()
            }
        }
    }

    override fun close() {
        workerThread.stop(true)
        quickFinder.stop(true)
    }

    override fun add(selector: FindSimilarTask.TaskSelector, config: FindSimilarTask.TaskConfig?): Int {
        //必须在事务外调用。若包在外层事务里，插入要等外层提交才可见，工作线程会先看到空队列并退出。
        if(data.db.transactionManager.currentTransaction != null) {
            throw IllegalStateException("SimilarFinder.add() must be called outside a database transaction.")
        }

        val id = data.db.transaction {
            data.db.insertAndGenerateKey(FindSimilarTasks) {
                set(it.selector, selector)
                set(it.config, config ?: appdata.setting.findSimilar.defaultTaskConf)
                set(it.recordTime, Instant.now())
            } as Int
        }

        counter.addTotal(1)
        //先提交再唤醒。锁只包住内存里的代际递增，不在持有工作线程锁时再去拿数据库锁。
        workerThread.notifyEnqueued()

        return id
    }

    override fun delete(id: Int) {
        if(data.db.delete(FindSimilarTasks) { it.id eq id } <= 0) {
            throw be(NotFound())
        }else{
            counter.addTotal(-1)
        }
    }

    override fun addQuickFind(selector: QuickFindSelector): Int {
        synchronized(quickFinder) {
            val r = QuickFinderResult(++quickFinder.nextId, selector, false, emptyList())
            quickFinder.memories.add(r)
            if(quickFinder.memories.size >= 100) {
                for(i in 0..(quickFinder.memories.size - 100)) {
                    val rm = quickFinder.memories.removeFirst()
                    quickFinder.list.remove(rm.id)
                }
            }
            quickFinder.list[r.id] = r
            quickFinder.queue.add(r)
            quickFinder.start()
            return r.id
        }
    }

    override fun getQuickFind(id: Int): QuickFinderResult? {
        return quickFinder.list[id]
    }

    override fun castQuickFindToTask(id: Int): Int? {
        val r = quickFinder.list[id]
        if(r != null && r.succeed && r.imageIds.isNotEmpty()) {
            val selector = FindSimilarTask.TaskSelectorOfImages(r.imageIds)
            val config = FindSimilarTask.TaskConfig(
                findBySimilarity = true, filterInCurrentScope = true,
                findBySourceIdentity = false, findBySourcePart = false, findBySourceRelation = false, findBySourceBook = false,
                filterBySourcePart = false, filterByAuthor = false, filterByTopic = false, filterByPartition = false,
                filterBySourceBook = false, filterBySourceRelation = false, filterBySourceTagType = emptyList()
            )

            return add(selector, config)
        }
        return null
    }

    private fun processIgnoredDeleted(events: PackagedBusEvent) {
        events.which {
            all<IllustDeleted> { events ->
                val illustIds = events.filter { it.illustType == IllustType.IMAGE }.map { it.illustId }
                if(illustIds.isNotEmpty()) data.db.transaction {
                    data.db.delete(FindSimilarIgnores) { (it.type eq FindSimilarIgnored.IgnoredType.EDGE) and (it.firstTarget inList illustIds) or (it.secondTarget inList illustIds) }
                }
            }
        }
    }
}

class SimilarFinderWorkThread(private val data: DataRepository, private val bus: EventBus, private val counter: TaskCounterModule.Counter) : ControlledLoopThread() {
    private val log = LoggerFactory.getLogger(SimilarFinderWorkThread::class.java)

    /**
     * 每次成功入队后递增。工作线程用它判断“查到空队列”之后有没有新任务提交，从而避免空转退出把刚提交的任务丢下。
     * 只在本对象的锁内修改。
     */
    @Volatile
    private var epoch = 0

    /** 本次进程内已确认无法处理的任务。留下记录，重启后还会再试一次。 */
    private val skippedIds = mutableSetOf<Int>()

    /**
     * 有新任务已经提交。调用方必须保证对应的行已经对其他连接可见。
     */
    fun notifyEnqueued() {
        synchronized(this) {
            epoch += 1
            start()
        }
    }

    override fun run() {
        val seen = epoch
        val model = try {
            nextTask()
        }catch(e: InterruptedException) {
            Thread.currentThread().interrupt()
            return
        }catch(e: Exception) {
            //读队列失败不能把线程打死，否则已经入队的任务要一直等到下一次 add。
            onFailure(null, e)
            return
        }
        if(model == null) {
            synchronized(this) {
                if(epoch == seen) {
                    this.stop()
                }
            }
            return
        }

        try {
            val config = model.config
            val entityLoader = EntityLoader(data, config)
            val graphBuilder = GraphBuilder(data, entityLoader, config)
            val recordBuilder = RecordBuilder(data, bus)
            val graph = graphBuilder.process(model.selector)
            recordBuilder.loadGraph(graph)
            //结果和任务删除同一次提交。失败回滚后重试不会留下半成品。
            recordBuilder.generateRecords {
                data.db.delete(FindSimilarTasks) { it.id eq model.id }
            }

            counter.addCount(1)
        }catch(e: InterruptedException) {
            Thread.currentThread().interrupt()
        }catch(e: Exception) {
            onFailure(model.id, e)
        }
    }

    private fun onFailure(taskId: Int?, error: Exception) {
        if(isDatabaseLock(error)) {
            //锁冲突是瞬时的。线程继续活着，下一轮还会取到这条任务。
            log.warn("Find similar task {} is blocked by a database lock, will retry.", taskId)
            pause()
            return
        }
        if(taskId != null) {
            skippedIds.add(taskId)
            log.error("Find similar task {} failed and will be skipped until restart.", taskId, error)
        }else{
            log.error("Find similar worker failed while reading the queue.", error)
            pause()
        }
    }

    private fun pause() {
        try {
            Thread.sleep(200)
        }catch(e: InterruptedException) {
            Thread.currentThread().interrupt()
        }
    }

    private fun nextTask(): FindSimilarTask? {
        return if(skippedIds.isEmpty()) {
            data.db.sequenceOf(FindSimilarTasks).firstOrNull()
        }else{
            data.db.sequenceOf(FindSimilarTasks).firstOrNull { it.id notInList skippedIds }
        }
    }

    private fun isDatabaseLock(error: Throwable): Boolean {
        var current: Throwable? = error
        while(current != null) {
            if(current is SQLException && (current.errorCode == SQLITE_BUSY || current.errorCode == SQLITE_LOCKED)) {
                return true
            }
            val message = current.message?.lowercase() ?: ""
            if("database is locked" in message || "sqlite_busy" in message || "sqlite_locked" in message) {
                return true
            }
            current = current.cause
        }
        return false
    }

    companion object {
        private const val SQLITE_BUSY = 5
        private const val SQLITE_LOCKED = 6
    }
}