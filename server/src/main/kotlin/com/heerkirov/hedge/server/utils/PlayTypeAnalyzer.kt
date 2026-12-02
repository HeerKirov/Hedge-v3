package com.heerkirov.hedge.server.utils

import com.heerkirov.hedge.server.enums.PlayType
import java.io.File
import java.io.IOException
import java.io.RandomAccessFile

/**
 * 导入阶段的元数据分析：根据扩展名，并在可能时读取文件头，确定 [PlayType]。
 * - jpg/jpeg 为静态；gif 为动态；mp4、webm、ogv 为视频。
 * - png、webp 读取容器头。能确认存在动画块时记为动态，否则记为静态。
 */
object PlayTypeAnalyzer {
    private val PNG_SIGNATURE = byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)

    fun resolve(file: File): PlayType {
        val extension = file.extension.lowercase()
        return try {
            when (extension) {
                "jpeg", "jpg", "jpe" -> PlayType.STATIC
                "gif" -> PlayType.DYNAMIC
                "mp4", "webm", "ogv" -> PlayType.VIDEO
                "png" -> if (isAnimatedPng(file)) PlayType.DYNAMIC else PlayType.STATIC
                "webp" -> if (isAnimatedWebp(file)) PlayType.DYNAMIC else PlayType.STATIC
                else -> PlayType.fromExtension(extension)
            }
        } catch (_: Exception) {
            PlayType.fromExtension(extension)
        }
    }

    /**
     * APNG 在首个 IDAT 之前包含 acTL 块。读不到或结构不完整时视为静态。
     */
    private fun isAnimatedPng(file: File): Boolean {
        return try {
            RandomAccessFile(file, "r").use { raf ->
                if (raf.length() < PNG_SIGNATURE.size) return false
                val signature = ByteArray(PNG_SIGNATURE.size)
                raf.readFully(signature)
                if (!signature.contentEquals(PNG_SIGNATURE)) return false

                val lengthBuf = ByteArray(4)
                val typeBuf = ByteArray(4)
                while (raf.filePointer + 8 <= raf.length()) {
                    raf.readFully(lengthBuf)
                    raf.readFully(typeBuf)
                    val type = String(typeBuf, Charsets.US_ASCII)
                    if (type == "acTL") return true
                    if (type == "IDAT" || type == "IEND") return false

                    val length = readUint32BE(lengthBuf)
                    val next = raf.filePointer + length + 4
                    if (next > raf.length()) return false
                    raf.seek(next)
                }
                false
            }
        } catch (_: IOException) {
            false
        }
    }

    /**
     * 动态 WebP 使用 VP8X 的 animation 标志，或直接包含 ANIM/ANMF 块。
     * 简单 VP8/VP8L 图像没有这些块。读不到或结构不完整时视为静态。
     */
    private fun isAnimatedWebp(file: File): Boolean {
        return try {
            RandomAccessFile(file, "r").use { raf ->
                if (raf.length() < 12) return false
                val header = ByteArray(12)
                raf.readFully(header)
                if (String(header, 0, 4, Charsets.US_ASCII) != "RIFF") return false
                if (String(header, 8, 4, Charsets.US_ASCII) != "WEBP") return false

                val chunkHeader = ByteArray(8)
                while (raf.filePointer + 8 <= raf.length()) {
                    raf.readFully(chunkHeader)
                    val type = String(chunkHeader, 0, 4, Charsets.US_ASCII)
                    val size = readUint32LE(chunkHeader, 4)
                    val dataStart = raf.filePointer
                    when (type) {
                        "VP8X" -> {
                            if (size < 1 || dataStart >= raf.length()) return false
                            val flags = raf.read()
                            if (flags and 0x02 != 0) return true
                        }
                        "ANIM", "ANMF" -> return true
                        "VP8 ", "VP8L" -> return false
                    }
                    val paddedSize = size + (size and 1L)
                    val next = dataStart + paddedSize
                    if (next > raf.length()) return false
                    raf.seek(next)
                }
                false
            }
        } catch (_: IOException) {
            false
        }
    }

    private fun readUint32BE(buf: ByteArray): Long {
        return ((buf[0].toLong() and 0xFF) shl 24) or
            ((buf[1].toLong() and 0xFF) shl 16) or
            ((buf[2].toLong() and 0xFF) shl 8) or
            (buf[3].toLong() and 0xFF)
    }

    private fun readUint32LE(buf: ByteArray, offset: Int): Long {
        return (buf[offset].toLong() and 0xFF) or
            ((buf[offset + 1].toLong() and 0xFF) shl 8) or
            ((buf[offset + 2].toLong() and 0xFF) shl 16) or
            ((buf[offset + 3].toLong() and 0xFF) shl 24)
    }
}
