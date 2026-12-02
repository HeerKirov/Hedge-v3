package com.heerkirov.hedge.server.enums

/**
 * FileRecord.playType: 文件的播放类型。
 * 枚举序对应数据库中的 tinyint，不可调整已有项的顺序。
 */
enum class PlayType {
    /**
     * 静态图片。
     */
    STATIC,

    /**
     * 动态图片。例如 gif、动态 webp、动态 png。
     */
    DYNAMIC,

    /**
     * 视频。
     */
    VIDEO;

    companion object {
        /**
         * 仅按扩展名推导播放类型，不读取文件内容。
         * jpg/jpeg、png、webp 以及其余未列出的格式记为静态；gif 记为动态；mp4、webm、ogv 记为视频。
         * png 与 webp 是否动态需要分析文件内容，见导入阶段的元数据分析。
         */
        fun fromExtension(extension: String): PlayType {
            return when (extension.lowercase()) {
                "gif" -> DYNAMIC
                "mp4", "webm", "ogv" -> VIDEO
                else -> STATIC
            }
        }
    }
}
