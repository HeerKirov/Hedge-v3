package com.heerkirov.hedge.server.utils.business

import com.heerkirov.hedge.server.constants.Filename
import com.heerkirov.hedge.server.dao.FileRecords
import com.heerkirov.hedge.server.dto.res.FilePath
import com.heerkirov.hedge.server.dto.res.NullableFilePath
import com.heerkirov.hedge.server.enums.FileStatus
import com.heerkirov.hedge.server.utils.Graphics
import org.ktorm.dsl.QueryRowSet


/**
 * 导出文件路径。
 */
private fun generateOriginalFilepath(block: String, fileId: Int, extension: String): String {
    return "${Filename.ORIGINAL_FILE_DIR}/$block/$fileId.$extension"
}

/**
 * 导出缩略图的路径。扩展名取自文件记录。
 */
private fun generateThumbnailFilepath(block: String, fileId: Int, extension: String): String {
    return "${Filename.THUMBNAIL_FILE_DIR}/$block/$fileId.$extension"
}

/**
 * 导出示意图的路径。扩展名取自文件记录。
 */
private fun generateSampleFilepath(block: String, fileId: Int, extension: String): String {
    return "${Filename.SAMPLE_FILE_DIR}/$block/$fileId.$extension"
}

/**
 * 直接从QueryRowSet中提取参数并生成origin/thumbnail/sample file。使用前确保FileRecord的id/block/extension/status/playType都在数据集中。
 */
fun filePathFrom(it: QueryRowSet): FilePath {
    val (f, t, s, e) = filePathOrNullFrom(it)
    if(t == null) throw NullPointerException("Thumbnail file path is null.")
    if(s == null) throw NullPointerException("Sample file path is null.")
    return FilePath(f, t, s, e)
}

/**
 * 直接从QueryRowSet中提取参数并生成origin/thumbnail/sample file。使用前确保FileRecord的id/block/extension/status/playType都在数据集中。
 * 如果文件尚未准备完毕，它会返回null的thumbnail和sample。
 */
fun filePathOrNullFrom(it: QueryRowSet): NullableFilePath {
    val fileId = it[FileRecords.id]!!
    val block = it[FileRecords.block]!!
    val extension = it[FileRecords.extension]!!
    val status = it[FileRecords.status]!!
    val playType = it[FileRecords.playType]!!
    val thumbnailExtension = it[FileRecords.thumbnailExtension] ?: "jpg"
    val sampleExtension = it[FileRecords.sampleExtension] ?: "jpg"
    val file = generateOriginalFilepath(block, fileId, extension)
    //thumbnail的选取：直接选thumbnail，没有thumbnail时，如果静态 jpeg/webp 原图可以直接充当缩略图就选 original，否则应该先选sample，sample也没有最后才可选original
    //这是因为静态 jpeg/webp 没有thumbnail而有sample时，唯一的可能是文件尺寸正位于sample-thumbnail区间，此时original充当了thumbnail的作用
    //png、gif、动态图和视频出现这种情况，是因为专用 thumbnail 已被挪去当 sample
    //这个比较怪异的选择逻辑是为了贴合FileGenerator的生成逻辑与FileStatus的枚举值。详情参考FileGenerator那边。
    val thumbnailFile = when(status) {
        FileStatus.READY -> generateThumbnailFilepath(block, fileId, thumbnailExtension)
        FileStatus.READY_WITHOUT_THUMBNAIL -> if(Graphics.originalCanServeAsDerived(extension, playType)) file else generateSampleFilepath(block, fileId, sampleExtension)
        FileStatus.READY_WITHOUT_THUMBNAIL_SAMPLE -> file
        FileStatus.NOT_READY -> null
    }
    //sample的选取：直接选sample,没有sample时必定也没有thumbnail，这时才选original
    val sampleFile = when(status) {
        FileStatus.READY, FileStatus.READY_WITHOUT_THUMBNAIL -> generateSampleFilepath(block, fileId, sampleExtension)
        FileStatus.READY_WITHOUT_THUMBNAIL_SAMPLE -> file
        FileStatus.NOT_READY -> null
    }
    return NullableFilePath(file, thumbnailFile, sampleFile, extension)
}

/**
 * 是否在存储中存在**专用**缩略图 / 示意图文件（与 [filePathOrNullFrom] 中为展示而降级选用的路径不是同一概念）。
 * 判定与 [com.heerkirov.hedge.server.components.backend.FileGenerator] 落盘时写入的 `thumbnail_size`、`sample_size` 一致：大于 0 表示对应层级已生成并记录。
 */
fun fileDedicatedThumbnailSampleFrom(it: QueryRowSet): Pair<Boolean, Boolean> {
    val hasThumbnail = it[FileRecords.thumbnailSize]!! > 0L
    val hasSample = it[FileRecords.sampleSize]!! > 0L
    return hasThumbnail to hasSample
}
