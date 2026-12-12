package com.heerkirov.hedge.server.utils.tools

import org.slf4j.LoggerFactory
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.Future
import kotlin.concurrent.thread

interface ControlledThread {
    val isAlive: Boolean
    fun start()
    fun stop(force: Boolean = false)
}

abstract class ControlledLoopThread(start: Boolean = false) : ControlledThread {
    private val log = LoggerFactory.getLogger(javaClass)

    @Volatile
    private var worker: Thread? = null

    init {
        if(start) {
            this.start()
        }
    }

    /**
     * 查看任务的活跃状态。
     * 必须对其他线程立即可见：工作线程会在锁外读它，start/stop 在锁内写它。
     */
    @Volatile
    final override var isAlive: Boolean = false
        private set

    /**
     * 启动任务。
     */
    override fun start() {
        synchronized(this) {
            if(!isAlive) {
                this.worker = thread(isDaemon = true, block = ::loop)
                isAlive = true
            }
        }
    }

    /**
     * 停止任务。
     * @param force 强制关闭任务，这将使用interrupt打断线程。
     */
    override fun stop(force: Boolean) {
        synchronized(this) {
            if(isAlive) {
                isAlive = false

                val worker = this.worker
                if(force && worker != null && worker.isAlive) {
                    worker.interrupt()
                }
                this.worker = null
            }
        }
    }

    private fun loop() {
        val self = Thread.currentThread()
        //用线程身份而不是单独的 isAlive 判断退出。stop 之后若马上又 start，旧线程必须退出，不能和新建线程一起跑。
        while(isAlive && worker === self) {
            try {
                run()
            }catch (e: InterruptedException) {
                if(!isAlive || worker !== self) break
            }catch(e: Throwable) {
                log.error("Background loop thread stopped.", e)
                synchronized(this) {
                    if(worker === self) {
                        isAlive = false
                        worker = null
                    }
                }
                break
            }
        }
    }

    abstract fun run()
}

abstract class ControlledLoopPoolThread(start: Boolean = false) : ControlledThread {
    private val log = LoggerFactory.getLogger(javaClass)
    private val pool: ExecutorService = Executors.newSingleThreadExecutor()
    private var future: Future<*>? = null
    @Volatile private var generation = 0

    init {
        if(start) {
            this.start()
        }
    }

    /**
     * 查看任务的活跃状态。
     */
    @Volatile
    final override var isAlive: Boolean = false
        private set

    /**
     * 启动任务。
     */
    override fun start() {
        synchronized(this) {
            if(!isAlive) {
                val generation = ++this.generation
                this.future = pool.submit { loop(generation) }
                isAlive = true
            }
        }
    }

    /**
     * 停止任务。
     * @param force 强制关闭任务，这将使用interrupt打断线程。
     */
    override fun stop(force: Boolean) {
        synchronized(this) {
            if(isAlive) {
                isAlive = false

                val future = this.future
                if(force && future != null && !(future.isDone || future.isCancelled)) {
                    future.cancel(true)
                }
                this.future = null
            }
        }
    }

    private fun loop(generation: Int) {
        while(isAlive && this.generation == generation) {
            try {
                run()
            }catch (e: InterruptedException) {
                if(!isAlive || this.generation != generation) break
            }catch(e: Throwable) {
                log.error("Background loop thread stopped.", e)
                synchronized(this) {
                    if(this.generation == generation) {
                        isAlive = false
                        future = null
                    }
                }
                break
            }
        }
    }

    abstract fun run()
}

/**
 * 产生一个受控线程。这是一个长期任务类的持久化线程，被控制器控制启动或停止。
 * @param thread 任务启动后，call函数将作为daemon thread无限运行。
 */
inline fun loopThread(start: Boolean = false, crossinline thread: () -> Unit): ControlledThread {
    return object : ControlledLoopThread(start) {
        override fun run() {
            thread()
        }
    }
}

/**
 * 产生一个受控线程。这是一个长期任务类的持久化线程，被控制器控制启动或停止。
 * @param thread 任务启动后，call函数将作为daemon thread无限运行。
 */
inline fun loopPoolThread(start: Boolean = false, crossinline thread: () -> Unit): ControlledThread {
    return object : ControlledLoopPoolThread(start) {
        override fun run() {
            thread()
        }
    }
}