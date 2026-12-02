package com.heerkirov.hedge.server.utils

import com.heerkirov.hedge.server.enums.PlayType
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals

class PlayTypeAnalyzerTest {
    @Test
    fun `extension only formats do not need a valid payload`() {
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("jpg", byteArrayOf(1, 2, 3))))
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("jpeg", byteArrayOf())))
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("jpe", byteArrayOf())))
        assertEquals(PlayType.DYNAMIC, PlayTypeAnalyzer.resolve(temp("gif", byteArrayOf(1))))
        assertEquals(PlayType.VIDEO, PlayTypeAnalyzer.resolve(temp("mp4", byteArrayOf(1))))
        assertEquals(PlayType.VIDEO, PlayTypeAnalyzer.resolve(temp("webm", byteArrayOf(1))))
        assertEquals(PlayType.VIDEO, PlayTypeAnalyzer.resolve(temp("ogv", byteArrayOf(1))))
    }

    @Test
    fun `png is dynamic only when acTL appears before IDAT`() {
        val still = png(
            "IHDR" to ByteArray(13),
            "IDAT" to byteArrayOf(1, 2, 3),
            "IEND" to byteArrayOf()
        )
        val animated = png(
            "IHDR" to ByteArray(13),
            "acTL" to ByteArray(8),
            "IDAT" to byteArrayOf(1, 2, 3),
            "IEND" to byteArrayOf()
        )
        val acTLAfterImageData = png(
            "IHDR" to ByteArray(13),
            "IDAT" to byteArrayOf(1),
            "acTL" to ByteArray(8),
            "IEND" to byteArrayOf()
        )

        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("png", still)))
        assertEquals(PlayType.DYNAMIC, PlayTypeAnalyzer.resolve(temp("png", animated)))
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("png", acTLAfterImageData)))
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("png", byteArrayOf(0, 1, 2))))
    }

    @Test
    fun `webp animation flag and chunks`() {
        val still = webp(listOf("VP8 " to byteArrayOf(1, 2, 3, 4)))
        val extendedStill = webp(listOf("VP8X" to ByteArray(10), "VP8L" to byteArrayOf(9)))
        val flagged = webp(listOf("VP8X" to byteArrayOf(0x02) + ByteArray(9)))
        val animChunk = webp(listOf("ANIM" to ByteArray(6), "ANMF" to byteArrayOf(1)))
        val paddedBeforeFlag = webp(listOf(
            "ALPH" to byteArrayOf(0x01),
            "VP8X" to byteArrayOf(0x02) + ByteArray(9)
        ))

        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("webp", still)))
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("webp", extendedStill)))
        assertEquals(PlayType.DYNAMIC, PlayTypeAnalyzer.resolve(temp("webp", flagged)))
        assertEquals(PlayType.DYNAMIC, PlayTypeAnalyzer.resolve(temp("webp", animChunk)))
        assertEquals(PlayType.DYNAMIC, PlayTypeAnalyzer.resolve(temp("webp", paddedBeforeFlag)))
        assertEquals(PlayType.STATIC, PlayTypeAnalyzer.resolve(temp("webp", byteArrayOf(0, 1, 2))))
    }

    private fun temp(extension: String, bytes: ByteArray): File {
        val file = File.createTempFile("play-type-", ".$extension")
        file.deleteOnExit()
        file.writeBytes(bytes)
        return file
    }

    private fun png(vararg chunks: Pair<String, ByteArray>): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))
        for ((type, data) in chunks) {
            val length = data.size
            out.write(byteArrayOf(
                (length ushr 24).toByte(),
                (length ushr 16).toByte(),
                (length ushr 8).toByte(),
                length.toByte()
            ))
            out.write(type.toByteArray(Charsets.US_ASCII))
            out.write(data)
            out.write(byteArrayOf(0, 0, 0, 0))
        }
        return out.toByteArray()
    }

    private fun webp(chunks: List<Pair<String, ByteArray>>): ByteArray {
        val body = ByteArrayOutputStream()
        body.write("WEBP".toByteArray(Charsets.US_ASCII))
        for ((type, data) in chunks) {
            body.write(type.toByteArray(Charsets.US_ASCII))
            val size = data.size
            body.write(byteArrayOf(
                size.toByte(),
                (size ushr 8).toByte(),
                (size ushr 16).toByte(),
                (size ushr 24).toByte()
            ))
            body.write(data)
            if (size % 2 == 1) body.write(0)
        }
        val payload = body.toByteArray()
        val out = ByteArrayOutputStream()
        out.write("RIFF".toByteArray(Charsets.US_ASCII))
        val size = payload.size
        out.write(byteArrayOf(
            size.toByte(),
            (size ushr 8).toByte(),
            (size ushr 16).toByte(),
            (size ushr 24).toByte()
        ))
        out.write(payload)
        return out.toByteArray()
    }
}
