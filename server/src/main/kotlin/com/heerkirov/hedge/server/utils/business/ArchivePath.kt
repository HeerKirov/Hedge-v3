package com.heerkirov.hedge.server.utils.business

/**
 * 校验归档路径段，避免把 `..`、分隔符或空段拼进存储目录。
 */
object ArchivePath {
    private val BLOCK = Regex("^[0-9a-fA-F]+$")
    private val SUFFIX = Regex("^[A-Za-z0-9]+$")

    fun isValidBlock(block: String): Boolean = BLOCK.matches(block)

    fun isValidFilename(filename: String): Boolean {
        return filename.isNotEmpty()
            && filename != "."
            && filename != ".."
            && '/' !in filename
            && '\\' !in filename
            && '\u0000' !in filename
    }

    fun isValidSuffix(suffix: String): Boolean = SUFFIX.matches(suffix)
}
