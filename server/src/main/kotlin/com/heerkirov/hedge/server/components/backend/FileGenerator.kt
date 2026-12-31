package com.heerkirov.hedge.server.components.backend

import com.heerkirov.hedge.server.components.appdata.AppDataManager
import com.heerkirov.hedge.server.components.bus.EventBus
import com.heerkirov.hedge.server.components.database.DataRepository
import com.heerkirov.hedge.server.components.database.transaction
import com.heerkirov.hedge.server.components.status.AppStatusDriver
import com.heerkirov.hedge.server.dao.FileFingerprints
import com.heerkirov.hedge.server.dao.FileRecords
import com.heerkirov.hedge.server.dao.Illusts
import com.heerkirov.hedge.server.dao.TrashedImages
import com.heerkirov.hedge.server.enums.AppLoadStatus
import com.heerkirov.hedge.server.enums.ArchiveType
import com.heerkirov.hedge.server.enums.FileStatus
import com.heerkirov.hedge.server.enums.FingerprintStatus
import com.heerkirov.hedge.server.enums.PlayType
import com.heerkirov.hedge.server.events.*
import com.heerkirov.hedge.server.exceptions.BusinessException
import com.heerkirov.hedge.server.exceptions.IllegalFileExtensionError
import com.heerkirov.hedge.server.functions.manager.FileManager
import com.heerkirov.hedge.server.functions.manager.TrashManager
import com.heerkirov.hedge.server.library.framework.DaemonThreadComponent
import com.heerkirov.hedge.server.model.FileRecord
import com.heerkirov.hedge.server.utils.*
import com.heerkirov.hedge.server.utils.DateTime.toPartitionDate
import com.heerkirov.hedge.server.utils.ktorm.asSequence
import com.heerkirov.hedge.server.utils.ktorm.first
import com.heerkirov.hedge.server.utils.tools.loopPoolThread
import com.heerkirov.hedge.server.utils.tools.assignmentTask
import org.ktorm.dsl.*
import org.ktorm.entity.*
import org.slf4j.LoggerFactory
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.time.Instant
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.LinkedList
import java.util.zip.ZipFile
import java.util.zip.ZipOutputStream
import kotlin.io.path.Path
import kotlin.math.absoluteValue

/**
 * 处理文件的后台任务。
 * - 每当添加了新的文件时，都在后台任务生成其缩略图，并解析其附加参数。
 * - 每当缩略图处理完成时，生成其指纹。
 * - 每当触发区块归档事件时，都在后台任务处理区块的归档。
 * - 程序启动时，扫描并清理所有已删除的文件，一并处理归档。
 * - 程序启动时，在后台检测并清理缓存文件。
 * - 已删除文件的自动清理。根据自动清理间隔，与当前时间间隔超出此日数的项会被清除。
 */
interface FileGenerator {
    /**
     * 按当前缩略图格式设置，重新生成指定文件的缩略图和示意图。不重算指纹。
     */
    fun regenerateThumbnails(fileIds: List<Int>)

    /**
     * 批量转换原图格式。不重新生成缩略图。
     */
    fun convertFormats(fileIds: List<Int>, targetExtension: String)
}

private const val ARCHIVE_INTERVAL: Long = 2000

class FileGeneratorImpl(private val appStatus: AppStatusDriver,
                        private val appdata: AppDataManager,
                        private val data: DataRepository,
                        private val bus: EventBus, private val taskCounter: TaskCounterModule, taskScheduler: TaskSchedulerModule,
                        private val trashManager: TrashManager,
                        private val fileManager: FileManager) : FileGenerator, DaemonThreadComponent {
    private val log = LoggerFactory.getLogger(FileGenerator::class.java)

    private val archiveQueue = LinkedList<ArchiveQueueUnit>()
    private val archiveTask = loopPoolThread(thread = ::archiveDaemon)
    private val thumbnailTask = assignmentTask(thread = ::thumbnailDaemon, poolSize = Runtime.getRuntime().availableProcessors())
    private val fingerprintTask = assignmentTask(thread = ::fingerprintDaemon, poolSize = (Runtime.getRuntime().availableProcessors() + 1) / 2)

    private val archiveCounter = taskCounter.counter(BackgroundTaskType.FILE_ARCHIVE)
    private val generateCounter = taskCounter.counter(BackgroundTaskType.FILE_GENERATE)
    private val maintenanceCounter = taskCounter.counter(BackgroundTaskType.FILE_MAINTENANCE)
    private val maintenanceExecutor = java.util.concurrent.Executors.newSingleThreadExecutor()

    init {
        bus.on(arrayOf(FileBlockArchived::class, FileCreated::class), ::receiveEvents)
        taskScheduler.dayStart(::dayStart)
    }

    override fun thread() {
        //使用thread来初始化：初始化是异步进行的
        if(appStatus.status == AppLoadStatus.READY) {
            Thread.sleep(1000)

            //读取status为NOT_READY的file，准备处理其缩略图
            val thumbnailTasks = data.db.from(FileRecords)
                .select(FileRecords.id)
                .where { FileRecords.status eq FileStatus.NOT_READY and FileRecords.deleted.not() }
                .orderBy(FileRecords.updateTime.asc())
                .map { it[FileRecords.id]!! }
            if(thumbnailTasks.isNotEmpty()) {
                thumbnailTask.addAll(thumbnailTasks)
                generateCounter.addTotal(thumbnailTasks.size)
            }

            //读取fingerStatus为NOT_READY且status不为NOT_READY的file，准备处理其指纹
            val fingerprintTasks = data.db.from(FileRecords)
                .select(FileRecords.id)
                .where { FileRecords.fingerStatus eq FingerprintStatus.NOT_READY and (FileRecords.status notEq FileStatus.NOT_READY) and FileRecords.deleted.not() }
                .orderBy(FileRecords.updateTime.asc())
                .map { it[FileRecords.id]!! }
            if(fingerprintTasks.isNotEmpty()) {
                fingerprintTask.addAll(fingerprintTasks)
                generateCounter.addTotal(fingerprintTasks.size)
            }
        }
    }

    override fun close() {
        archiveTask.stop(true)
        thumbnailTask.shutdown()
        fingerprintTask.shutdown()
        maintenanceExecutor.shutdownNow()
    }

    private fun dayStart() {
        //清理已过期的trashedImage
        cleanTrashedImages()

        //读取deleted为true的file，准备在归档线程中将其删除
        val anyDeletedBlocks = data.db.from(FileRecords)
            .select(FileRecords.block, count(FileRecords.id).aliased("count"))
            .where { FileRecords.deleted }
            .groupBy(FileRecords.block)
            .having { count(FileRecords.id).aliased("count") greater 0 }
            .asSequence()
            .map { it[FileRecords.block]!! }
            .toSet()
        val toBeArchivedBlocks = if(!appdata.storage.accessible) emptySet() else {
            val latestBlock = data.db.from(FileRecords)
                .select(FileRecords.block)
                .orderBy(FileRecords.id.desc())
                .limit(1)
                .map { it[FileRecords.block]!! }
                .firstOrNull()
                ?.toInt(16)
                ?: 1
            //从存储位置读取所有的directory，准备在归档线程中将其归档
            //筛选掉比latestBlock大的块，包括latestBlock。FileManager会管理latestBlock，并在它被归档时发出事件通知
            ArchiveType.entries.asSequence().flatMap { archiveType ->
                Path(appdata.storage.storageDir, archiveType.toString())
                    .toFile()
                    .listFiles { f -> f.isDirectory && (f.name.toIntOrNull(16)?.let { it < latestBlock } ?: false) }
                    ?.asSequence()
                    ?: emptySequence()
            }.map { it.name }.toSet()
        }
        if(anyDeletedBlocks.isNotEmpty() || toBeArchivedBlocks.isNotEmpty()) {
            synchronized(archiveQueue) {
                val blocks = anyDeletedBlocks + toBeArchivedBlocks
                archiveQueue.addAll(blocks.map { blockName ->
                    val toBeArchived = blockName in toBeArchivedBlocks
                    ArchiveQueueUnit(blockName, toBeArchived)
                })
                archiveTask.start()
                archiveCounter.addTotal(blocks.size)
            }
        }
    }

    private fun receiveEvents(e: PackagedBusEvent) {
        e.which {
            all<FileBlockArchived> { events ->
                synchronized(archiveQueue) {
                    for(event in events) {
                        val existedBlock = archiveQueue.find { it.block == event.block }
                        if(existedBlock != null) {
                            existedBlock.toBeArchived = true
                        }else{
                            archiveQueue.add(ArchiveQueueUnit(event.block, toBeArchived = true))
                            archiveCounter.addTotal(1)
                        }
                    }
                    archiveTask.start()
                }
            }
            all<FileCreated> { events ->
                thumbnailTask.addAll(events.map { it.fileId })
                generateCounter.addTotal(events.size)
            }
        }
    }

    private fun archiveDaemon() {
        try {
            Thread.sleep(ARCHIVE_INTERVAL)
        }catch (e: InterruptedException) {
            return
        }

        val (block, toBeArchived) = synchronized(archiveQueue) {
            if(archiveQueue.isNotEmpty()) {
                archiveQueue.removeAt(0)
            }else{
                archiveTask.stop()
                return
            }
        }

        if(!appdata.storage.accessible) {
            log.warn("File storage path ${appdata.storage.storageDir} is not accessible. Archive processor is paused.")
            return
        }

        try {
            //在进行处理前，先检查是否所有文件都已READY。如果存在NOT_READY的文件，则将任务放回队列，推迟任务。
            //这确实有可能造成已删除文件的清理延后，但按照文件process的速度，这完全可以接受。
            val anyNotReady = data.db.from(FileRecords)
                .select((count(FileRecords.id) greater 0).aliased("any_not_ready"))
                .where { FileRecords.deleted.not() and (FileRecords.block eq block) and ((FileRecords.status eq FileStatus.NOT_READY) or (FileRecords.fingerStatus eq FingerprintStatus.NOT_READY)) }
                .first()
                .getBoolean("any_not_ready")
            if(anyNotReady) {
                synchronized(archiveQueue) {
                    archiveQueue.find { it.block == block }
                        ?.also { if(toBeArchived) it.toBeArchived = true }
                        ?: archiveQueue.add(ArchiveQueueUnit(block, toBeArchived))
                }
                return
            }
            fileManager.withBlockStorageLock(block) {
                val blockRecords = data.db.from(FileRecords)
                    .select(
                        FileRecords.id, FileRecords.deleted, FileRecords.extension,
                        FileRecords.thumbnailSize, FileRecords.sampleSize,
                        FileRecords.thumbnailExtension, FileRecords.sampleExtension
                    )
                    .where { FileRecords.block eq block }
                    .asSequence()
                    .map {
                        BlockArchiveRecord(
                            id = it[FileRecords.id]!!,
                            deleted = it[FileRecords.deleted]!!,
                            extension = it[FileRecords.extension]!!,
                            thumbnailSize = it[FileRecords.thumbnailSize]!!,
                            sampleSize = it[FileRecords.sampleSize]!!,
                            thumbnailExtension = it[FileRecords.thumbnailExtension]!!,
                            sampleExtension = it[FileRecords.sampleExtension]!!
                        )
                    }
                    .toList()
                val liveRecords = blockRecords.filter { !it.deleted }
                val toBeDeletedFiles = blockRecords.filter { it.deleted }.map { it.id }.toSet()
                //归档只保留库当前指向的文件名。目录里对不上的残留不能触发替换，否则失败的转换会把 zip 里仍在使用的旧文件丢掉。
                val originalNames = liveRecords.map { "${it.id}.${it.extension}" }.toSet()
                val thumbnailNames = liveRecords.filter { it.thumbnailSize > 0L }.map { "${it.id}.${it.thumbnailExtension}" }.toSet()
                val sampleNames = liveRecords.filter { it.sampleSize > 0L }.map { "${it.id}.${it.sampleExtension}" }.toSet()

                processBlockArchive(ArchiveType.SAMPLE, block, sampleNames, toBeArchived)
                processBlockArchive(ArchiveType.THUMBNAIL, block, thumbnailNames, toBeArchived)
                processBlockArchive(ArchiveType.ORIGINAL, block, originalNames, toBeArchived)

                if(toBeDeletedFiles.isNotEmpty()) {
                    data.db.transaction {
                        data.db.delete(FileRecords) { it.id inList toBeDeletedFiles and it.deleted }
                    }
                }
            }
        } catch (e: Exception) {
            log.error("Error occurred in archive task of block $block.", e)
        } finally {
            archiveCounter.addCount(1)
        }
    }

    private fun thumbnailDaemon(fileId: Int) {
        if(!appdata.storage.accessible) {
            log.warn("File storage path ${appdata.storage.storageDir} is not accessible. Thumbnail generator is paused.")
            bus.emit(FileProcessError(fileId, "THUMBNAIL", "File storage path is not accessible."))
            return
        }

        try {
            val fileRecord = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId }
            if(fileRecord != null) {
                if(fileRecord.status == FileStatus.NOT_READY) {
                    fileManager.withBlockStorageLock(fileRecord.block) {
                        val latest = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId } ?: return@withBlockStorageLock
                        if(latest.status != FileStatus.NOT_READY) {
                            fingerprintTask.add(latest.id)
                            return@withBlockStorageLock
                        }
                        val file = Path(appdata.storage.storageDir, ArchiveType.ORIGINAL.toString(), latest.block, "${latest.id}.${latest.extension}").toFile()
                        if(file.exists()) {
                            val generated = processThumbnail(latest, file)
                            val fileStatus = if(generated.thumbnailSize != null) FileStatus.READY
                                else if(generated.sampleSize != null) FileStatus.READY_WITHOUT_THUMBNAIL
                                else FileStatus.READY_WITHOUT_THUMBNAIL_SAMPLE
                            data.db.transaction {
                                data.db.update(FileRecords) {
                                    where { it.id eq latest.id }
                                    set(it.status, fileStatus)
                                    set(it.thumbnailSize, generated.thumbnailSize ?: 0)
                                    set(it.sampleSize, generated.sampleSize ?: 0)
                                    set(it.thumbnailExtension, generated.format)
                                    set(it.sampleExtension, generated.format)
                                    if(generated.videoDuration != null) set(it.videoDuration, generated.videoDuration)
                                    set(it.resolutionWidth, generated.resolutionWidth)
                                    set(it.resolutionHeight, generated.resolutionHeight)
                                    set(it.playType, generated.playType)
                                }
                            }

                            fingerprintTask.add(latest.id)
                        }else{
                            log.warn("Thumbnail generating failed because file ${file.absolutePath} not exists.")
                            bus.emit(FileProcessError(fileId, "THUMBNAIL", "Thumbnail generating failed because file ${file.absolutePath} not exists."))
                        }
                    }
                }else{
                    fingerprintTask.add(fileRecord.id)
                }
            }
        }catch (e: Exception) {
            log.error("Error occurred in thumbnail task of file $fileId.", e)
            bus.emit(FileProcessError(fileId, "THUMBNAIL", e.message ?: ""))
            generateCounter.addCount(1)
        }
    }

    private fun fingerprintDaemon(fileId: Int) {
        if(!appdata.storage.accessible) {
            log.warn("File storage path ${appdata.storage.storageDir} is not accessible. Fingerprint generator is paused.")
            bus.emit(FileProcessError(fileId, "FINGERPRINT", "File storage path is not accessible."))
            return
        }

        var snapshot: File? = null
        try {
            val fileRecord = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId }
            if(fileRecord != null) {
                if(fileRecord.fingerStatus == FingerprintStatus.NOT_READY && fileRecord.status != FileStatus.NOT_READY) {
                    var alreadyDone = false
                    var missingPath: String? = null
                    fileManager.withBlockStorageLock(fileRecord.block) {
                        val latest = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId } ?: return@withBlockStorageLock
                        if(latest.deleted) return@withBlockStorageLock
                        if(latest.fingerStatus != FingerprintStatus.NOT_READY) {
                            alreadyDone = true
                            return@withBlockStorageLock
                        }
                        if(latest.status == FileStatus.NOT_READY) return@withBlockStorageLock

                        snapshot = materializeFingerprintSource(latest)
                        if(snapshot == null) {
                            missingPath = fingerprintSourcePath(latest)
                        }
                    }

                    if(alreadyDone) {
                        bus.emit(FileReady(fileId))
                    }else if(snapshot != null) {
                        val result = try { Similarity.process(snapshot!!) }catch (e: BusinessException) {
                            if(e.exception is IllegalFileExtensionError) {
                                //忽略文件类型不支持的错误，且不生成指纹，直接退出
                                null
                            }else{
                                throw e
                            }
                        }

                        data.db.transaction {
                            val current = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId }
                            if(current != null && current.fingerStatus == FingerprintStatus.NOT_READY) {
                                if(result != null) {
                                    data.db.insert(FileFingerprints) {
                                        set(it.fileId, fileId)
                                        set(it.createTime, Instant.now())
                                        set(it.pHashSimple, result.pHashSimple)
                                        set(it.dHashSimple, result.dHashSimple)
                                        set(it.pHash, result.pHash)
                                        set(it.dHash, result.dHash)
                                    }
                                    data.db.update(FileRecords) {
                                        where { it.id eq fileId }
                                        set(it.fingerStatus, FingerprintStatus.READY)
                                    }
                                }else{
                                    data.db.update(FileRecords) {
                                        where { it.id eq fileId }
                                        set(it.fingerStatus, FingerprintStatus.NONE)
                                    }
                                }
                            }
                        }
                        bus.emit(FileReady(fileId))
                    }else if(missingPath != null) {
                        log.warn("Fingerprint generating failed because file $missingPath not exists.")
                        bus.emit(FileProcessError(fileId, "FINGERPRINT", "Fingerprint generating failed because file $missingPath not exists."))
                    }
                }else if(fileRecord.fingerStatus != FingerprintStatus.NOT_READY) {
                    bus.emit(FileReady(fileId))
                }
            }
        }catch (e: Exception) {
            log.error("Error occurred in fingerprint task of file $fileId.", e)
            bus.emit(FileProcessError(fileId, "FINGERPRINT", e.message ?: ""))
        }finally {
            snapshot?.deleteIfExists()
            generateCounter.addCount(1)
        }
    }

    private fun cleanTrashedImages() {
        if(appdata.setting.storage.autoCleanTrashes) {
            if(!appdata.storage.accessible) {
                log.warn("cleanTrashedImages not executed, because storage dir is not accessible.")
                return
            }

            val deadline = Instant.now()
                .toPartitionDate(appdata.setting.server.timeOffsetHour)
                .minus(appdata.setting.storage.autoCleanTrashesIntervalDay.absoluteValue.toLong(), ChronoUnit.DAYS)
                .let { LocalDateTime.of(it, LocalTime.MIN).atZone(ZoneId.systemDefault()).toInstant() }
            val imageIds = data.db.from(TrashedImages)
                .select(TrashedImages.imageId)
                .where { TrashedImages.trashedTime lessEq deadline }
                .map { it[TrashedImages.imageId]!! }

            trashManager.deleteTrashedImage(imageIds)

            if(imageIds.isNotEmpty()) {
                log.info("${imageIds.size} trashed images have been cleared.")
            }
        }
    }

    private fun processThumbnail(fileRecord: FileRecord, file: File): GeneratedThumbnail {
        val format = Graphics.normalizeDerivedFormat(appdata.setting.storage.thumbnailFormat)
        //生成thumbnail。静态 jpeg/webp 尺寸不超过阈值时跳过，png、动图和视频仍生成目标格式的派生图。
        val (thumbnailTempFile, resolutionWidth, resolutionHeight, videoDuration, playType) = Graphics.generateThumbnail(file, Graphics.THUMBNAIL_RESIZE_AREA, format)
        //生成sample。传入的是已生成的缩略图或原图；静态 jpeg/webp 尺寸不超过阈值时跳过。
        val (sampleTempFile, _, _, _) = Graphics.generateThumbnail(thumbnailTempFile ?: file, Graphics.SAMPLE_RESIZE_AREA, format)

        //当尺寸小于sample且已有派生 thumbnail 时，可以只保留这一张图。
        //此时，需要把thumbnail当作sample去处理。即，sample总是优先于thumbnail。
        val thumbnailFileSize = if(thumbnailTempFile != null && sampleTempFile != null) {
            val thumbnailPath = Path(appdata.storage.storageDir, ArchiveType.THUMBNAIL.toString(), fileRecord.block, "${fileRecord.id}.$format")
            val thumbnailFile = thumbnailPath.toFile()
            val fileSize = thumbnailTempFile.length()
            try {
                thumbnailFile.parentFile.mkdirs()
                Files.move(thumbnailTempFile.toPath(), thumbnailPath, StandardCopyOption.REPLACE_EXISTING)
            }catch (e: Exception) {
                thumbnailFile.deleteIfExists()
                throw e
            } finally {
                thumbnailTempFile.deleteIfExists()
            }
            fileSize
        }else{
            null
        }
        val sampleFileSize = if(sampleTempFile != null) {
            val samplePath = Path(appdata.storage.storageDir, ArchiveType.SAMPLE.toString(), fileRecord.block, "${fileRecord.id}.$format")
            val sampleFile = samplePath.toFile()
            val fileSize = sampleTempFile.length()
            try {
                sampleFile.parentFile.mkdirs()
                Files.move(sampleTempFile.toPath(), samplePath, StandardCopyOption.REPLACE_EXISTING)
            }catch (e: Exception) {
                sampleFile.deleteIfExists()
                throw e
            } finally {
                sampleTempFile.deleteIfExists()
            }
            fileSize
        }else if (thumbnailTempFile != null) {
            val samplePath = Path(appdata.storage.storageDir, ArchiveType.SAMPLE.toString(), fileRecord.block, "${fileRecord.id}.$format")
            val sampleFile = samplePath.toFile()
            val fileSize = thumbnailTempFile.length()
            try {
                sampleFile.parentFile.mkdirs()
                Files.move(thumbnailTempFile.toPath(), samplePath, StandardCopyOption.REPLACE_EXISTING)
            }catch (e: Exception) {
                sampleFile.deleteIfExists()
                throw e
            } finally {
                thumbnailTempFile.deleteIfExists()
            }
            fileSize
        }else{
            null
        }
        return GeneratedThumbnail(thumbnailFileSize, sampleFileSize, format, resolutionWidth, resolutionHeight, videoDuration, playType)
    }

    override fun regenerateThumbnails(fileIds: List<Int>) {
        enqueueMaintenance(fileIds) { fileId -> regenerateOne(fileId) }
    }

    override fun convertFormats(fileIds: List<Int>, targetExtension: String) {
        val target = targetExtension.lowercase()
        if(target != "jpg" && target != "webp") throw IllegalArgumentException("Unsupported target format $targetExtension.")
        enqueueMaintenance(fileIds) { fileId -> convertOne(fileId, target) }
    }

    private fun enqueueMaintenance(fileIds: List<Int>, action: (Int) -> MaintenanceOutcome) {
        val ids = fileIds.distinct()
        if(ids.isEmpty()) return
        maintenanceCounter.addTotal(ids.size)
        maintenanceExecutor.submit {
            var storageErrorRecorded = false
            for(id in ids) {
                try {
                    when(val outcome = action(id)) {
                        is MaintenanceOutcome.Fail -> {
                            if(outcome.storage) {
                                if(!storageErrorRecorded) {
                                    taskCounter.recordError(BackgroundTaskType.FILE_MAINTENANCE, "storage", outcome.message)
                                    storageErrorRecorded = true
                                }
                            }else{
                                taskCounter.recordError(BackgroundTaskType.FILE_MAINTENANCE, "file:$id", outcome.message)
                            }
                        }
                        else -> {}
                    }
                }catch (e: Exception) {
                    log.error("Error occurred in file maintenance of file $id.", e)
                    taskCounter.recordError(BackgroundTaskType.FILE_MAINTENANCE, "file:$id", e.message ?: "文件维护失败")
                }finally {
                    maintenanceCounter.addCount(1)
                }
            }
        }
    }

    private fun regenerateOne(fileId: Int): MaintenanceOutcome {
        if(!appdata.storage.accessible) {
            log.warn("File storage path ${appdata.storage.storageDir} is not accessible. Thumbnail regeneration is paused.")
            return MaintenanceOutcome.Fail("存储路径不可访问", storage = true)
        }
        val fileRecord = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId } ?: return MaintenanceOutcome.Skip
        if(fileRecord.deleted || fileRecord.status == FileStatus.NOT_READY) return MaintenanceOutcome.Skip

        var outcome: MaintenanceOutcome = MaintenanceOutcome.Skip
        fileManager.withBlockStorageLock(fileRecord.block) {
            val latest = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId } ?: return@withBlockStorageLock
            if(latest.deleted || latest.status == FileStatus.NOT_READY) return@withBlockStorageLock

            //与读图、格式转换走同一套取原图规则，避免目录里的空文件挡住 zip 中的完整原图。
            val temporary = materializeOriginal(latest)
            if(temporary == null) {
                log.warn("Thumbnail regeneration failed because original of file $fileId not exists.")
                outcome = MaintenanceOutcome.Fail("原图不存在")
                return@withBlockStorageLock
            }
            try {
                val generated = processThumbnail(latest, temporary)
                val fileStatus = if(generated.thumbnailSize != null) FileStatus.READY
                    else if(generated.sampleSize != null) FileStatus.READY_WITHOUT_THUMBNAIL
                    else FileStatus.READY_WITHOUT_THUMBNAIL_SAMPLE
                data.db.transaction {
                    data.db.update(FileRecords) {
                        where { it.id eq latest.id }
                        set(it.status, fileStatus)
                        set(it.thumbnailSize, generated.thumbnailSize ?: 0)
                        set(it.sampleSize, generated.sampleSize ?: 0)
                        set(it.thumbnailExtension, generated.format)
                        set(it.sampleExtension, generated.format)
                    }
                }
                removeReplacedDerived(ArchiveType.THUMBNAIL, latest.block, latest.id, latest.thumbnailExtension, generated.format, generated.thumbnailSize != null)
                removeReplacedDerived(ArchiveType.SAMPLE, latest.block, latest.id, latest.sampleExtension, generated.format, generated.sampleSize != null)
                outcome = MaintenanceOutcome.Success
            }finally {
                temporary.deleteIfExists()
            }
        }
        if(outcome == MaintenanceOutcome.Success) {
            emitIllustFileUpdated(fileId)
        }
        return outcome
    }

    private fun convertOne(fileId: Int, target: String): MaintenanceOutcome {
        if(!appdata.storage.accessible) {
            return MaintenanceOutcome.Fail("存储路径不可访问", storage = true)
        }
        val fileRecord = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId } ?: return MaintenanceOutcome.Skip
        if(fileRecord.deleted) return MaintenanceOutcome.Skip
        if(fileRecord.extension == target) return MaintenanceOutcome.Skip
        if(!canConvertFormat(fileRecord.extension, target)) return MaintenanceOutcome.Skip

        val before = fileRecord.extension
        val converted = fileManager.convertFileFormat(fileId, target)
        if(!converted) {
            return MaintenanceOutcome.Fail("原图不存在或转换失败")
        }
        val after = data.db.sequenceOf(FileRecords).firstOrNull { it.id eq fileId }?.extension
        if(after != null && before != after) {
            emitIllustFileUpdated(fileId)
        }
        return MaintenanceOutcome.Success
    }

    private fun canConvertFormat(extension: String, target: String): Boolean {
        return when(target) {
            "webp" -> extension == "jpg" || extension == "png"
            "jpg" -> extension == "png" || extension == "webp"
            else -> false
        }
    }

    /**
     * 文件路径或派生图变化后，通知引用该文件的图像和集合刷新列表与详情。
     */
    private fun emitIllustFileUpdated(fileId: Int) {
        val events = data.db.from(Illusts)
            .select(Illusts.id, Illusts.type)
            .where { Illusts.fileId eq fileId }
            .map { IllustUpdated(it[Illusts.id]!!, it[Illusts.type]!!.toIllustType(), listUpdated = true, detailUpdated = true) }
        if(events.isNotEmpty()) {
            bus.emit(events)
        }
    }

    private fun materializeOriginal(fileRecord: FileRecord): File? {
        return materializeArchiveFile(ArchiveType.ORIGINAL, fileRecord.block, "${fileRecord.id}.${fileRecord.extension}", fileRecord.extension)
    }

    /**
     * 指纹优先使用示意图；没有专用示意图时使用原图。读取走统一归档接口，目录和 zip 都能取到当前文件。
     */
    private fun materializeFingerprintSource(fileRecord: FileRecord): File? {
        return if(fileRecord.status == FileStatus.READY_WITHOUT_THUMBNAIL_SAMPLE) {
            materializeArchiveFile(ArchiveType.ORIGINAL, fileRecord.block, "${fileRecord.id}.${fileRecord.extension}", fileRecord.extension)
        }else{
            materializeArchiveFile(ArchiveType.SAMPLE, fileRecord.block, "${fileRecord.id}.${fileRecord.sampleExtension}", fileRecord.sampleExtension)
        }
    }

    private fun fingerprintSourcePath(fileRecord: FileRecord): String {
        return if(fileRecord.status == FileStatus.READY_WITHOUT_THUMBNAIL_SAMPLE) {
            "${ArchiveType.ORIGINAL}/${fileRecord.block}/${fileRecord.id}.${fileRecord.extension}"
        }else{
            "${ArchiveType.SAMPLE}/${fileRecord.block}/${fileRecord.id}.${fileRecord.sampleExtension}"
        }
    }

    private fun materializeArchiveFile(archiveType: ArchiveType, block: String, filename: String, extension: String): File? {
        val resource = fileManager.readFile(archiveType, block, filename) ?: return null
        val temp = Fs.temp(extension)
        try {
            resource.inputStream.use { input -> temp.outputStream().use { output -> input.copyTo(output) } }
        }catch (e: Exception) {
            temp.deleteIfExists()
            throw e
        }
        return temp
    }

    private fun removeReplacedDerived(archiveType: ArchiveType, block: String, fileId: Int, oldExtension: String, newExtension: String, stillPresent: Boolean) {
        if(oldExtension == newExtension && stillPresent) return
        Path(appdata.storage.storageDir, archiveType.toString(), block, "$fileId.$oldExtension").toFile().deleteIfExists()
    }

    private fun processBlockArchive(archiveType: ArchiveType, block: String, expectedNames: Set<String>, toBeArchived: Boolean) {
        val tmpZipPath = Path(appdata.storage.storageDir, archiveType.toString(), "$block.tmp.zip")
        val finalZipPath = Path(appdata.storage.storageDir, archiveType.toString(), "$block.zip")
        val oldZipPath = Path(appdata.storage.storageDir, archiveType.toString(), "$block.zip")
        val dirPath = Path(appdata.storage.storageDir, archiveType.toString(), block)

        var oldZip = oldZipPath.toFile().takeIf { it.exists() }?.let(::ZipFile)
        val dir = dirPath.toFile().takeIf { it.isDirectory }
        val tmpZip = tmpZipPath.toFile()
        val dirExpectedFiles = dir?.listFiles()
            ?.filter { it.isFile && !it.name.startsWith(".") && !it.name.endsWith(".tmp") && it.name in expectedNames }
            ?: emptyList()
        val dirExpectedNames = dirExpectedFiles.map { it.name }.toSet()

        try {
            if(oldZip == null && dir == null) {
                //skip it
            }else if(oldZip == null && !toBeArchived) {
                //如果toBeArchived为否，且并不存在之前的旧归档zip，那么此时不应该执行归档动作，只是删除库已不再指向的文件。
                var deletedInDirCount = 0
                dir!!.listFiles()?.forEach { file ->
                    if(file.isFile && !file.name.startsWith(".") && !file.name.endsWith(".tmp") && file.name !in expectedNames) {
                        file.deleteIfExists()
                        deletedInDirCount += 1
                    }
                }
                log.info("Block $archiveType/$block cleaned. $deletedInDirCount files-in-dir deleted.")
            }else{
                var addedFromZipCount = 0
                var addedFromDirCount = 0
                var deletedInZipCount = 0
                var deletedInDirCount = 0
                ZipOutputStream(tmpZip.outputStream()).use { zos ->
                    zos.setMethod(ZipOutputStream.STORED)

                    if(oldZip != null) {
                        for (entry in oldZip!!.entries()) {
                            //目录里已有同名新文件时，丢掉 zip 旧条目，改收目录文件。
                            if(entry.name in expectedNames && entry.name !in dirExpectedNames) {
                                zos.putEntry(entry, oldZip!!.getInputStream(entry))
                                addedFromZipCount += 1
                            }else{
                                deletedInZipCount += 1
                            }
                        }
                    }
                    if(dir != null) {
                        for (file in dir.listFiles()!!) {
                            if(!file.name.startsWith(".") && !file.name.endsWith(".tmp")) {
                                if(file.name in expectedNames) {
                                    zos.putFile(file)
                                    addedFromDirCount += 1
                                }else{
                                    deletedInDirCount += 1
                                }
                            }
                        }
                    }
                }

                //替换正式 zip 前先关闭旧包，避免文件仍被占用。
                oldZip?.close()
                oldZip = null

                if(addedFromDirCount > 0 || addedFromZipCount > 0) {
                    //存在任意文件被添加到zip时，将tmp.zip移动到final位置转正
                    //此处可以使用ATOMIC_MOVE，因为可以保证tmp zip和final zip位于同一个分区
                    Files.move(tmpZipPath, finalZipPath, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE)
                }else{
                    //不存在任何文件被添加时，tmp.zip和现存的正式zip都要被删除
                    tmpZip.deleteIfExists()
                    finalZipPath.toFile().deleteIfExists()
                }
                //删除dir目录，toBeDeleted的项因为不会被归档，所以在这一步被删除了
                dir?.deleteRecursively()

                log.info("Block $archiveType/$block ${if(addedFromZipCount > 0 || deletedInZipCount > 0) "re-archived" else "archived"}. ${
                    sequenceOf(
                        addedFromZipCount.takeIf { it > 0 }?.let { "$it files-from-zip added" },
                        addedFromDirCount.takeIf { it > 0 }?.let { "$it files-from-dir added" },
                        deletedInZipCount.takeIf { it > 0 }?.let { "$it files-in-zip deleted" },
                        deletedInDirCount.takeIf { it > 0 }?.let { "$it files-in-dir deleted" }
                    ).filterNotNull().joinToString()
                }")
            }
        }finally {
            oldZip?.close()
        }
    }
}

private data class ArchiveQueueUnit(val block: String, var toBeArchived: Boolean)

private data class BlockArchiveRecord(
    val id: Int,
    val deleted: Boolean,
    val extension: String,
    val thumbnailSize: Long,
    val sampleSize: Long,
    val thumbnailExtension: String,
    val sampleExtension: String
)

private sealed class MaintenanceOutcome {
    object Success : MaintenanceOutcome()
    object Skip : MaintenanceOutcome()
    data class Fail(val message: String, val storage: Boolean = false) : MaintenanceOutcome()
}

private data class GeneratedThumbnail(
    val thumbnailSize: Long?,
    val sampleSize: Long?,
    val format: String,
    val resolutionWidth: Int,
    val resolutionHeight: Int,
    val videoDuration: Long?,
    val playType: PlayType
)
