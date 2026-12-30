package com.heerkirov.hedge.server.utils

import com.heerkirov.hedge.server.enums.PlayType
import com.heerkirov.hedge.server.exceptions.IllegalFileExtensionError
import com.heerkirov.hedge.server.exceptions.be
import net.coobird.thumbnailator.Thumbnails
import net.coobird.thumbnailator.filters.Canvas
import net.coobird.thumbnailator.geometry.Positions
import ws.schild.jave.MultimediaObject
import ws.schild.jave.ScreenExtractor
import ws.schild.jave.Encoder
import ws.schild.jave.encode.EncodingAttributes
import ws.schild.jave.encode.VideoAttributes
import ws.schild.jave.filters.PadFilter
import ws.schild.jave.filters.ScaleFilter
import ws.schild.jave.filters.helpers.ForceOriginalAspectRatio
import ws.schild.jave.info.VideoSize
import java.awt.Color
import java.io.File
import java.io.IOException
import javax.imageio.ImageIO
import javax.imageio.stream.FileImageInputStream
import kotlin.math.sqrt

/**
 * - 已知问题: 极少数的PNG图像(如sankaku/6217893)可能造成Error reading PNG metadata: Invalid chunk length错误。
 *   暂未找到合适的解决方案，除非直接捕获IIOException，然后用ImageIO直接强转JPEG，将其当做例外处理
 *   猜测此问题覆盖面可能极窄，因此暂搁置该问题，仅在此记录。
 */
object Graphics {
    const val THUMBNAIL_RESIZE_AREA = 1200 * 1200
    const val SAMPLE_RESIZE_AREA = 400 * 400
    private val BACKGROUND_COLOR = Color(245, 245, 245)

    init {
        //在mac上，调用Graphics组件时，会生成一个愚蠢的dock栏进程。为了隐藏掉这个进程，需要设置此属性
        System.setProperty("apple.awt.UIElement", "true")
        ImageIOPlugins.register()
    }

    /**
     * 使用全局通用策略生成缩略图，并获得原始分辨率与播放类型。
     * 静态 jpeg、静态 webp 在面积不超过阈值时返回 null，表示可以直接复用原图，不要求原图格式等于目标派生格式。
     * png 即使尺寸很小也要生成有损派生图。gif、动态图和视频一律生成静态派生图。
     * @return 缩略图文件的临时文件File。如果返回null，表示按照全局策略不需要生成缩略图。
     * @throws IllegalFileExtensionError 不支持的扩展名
     */
    fun generateThumbnail(src: File, resizeArea: Int, outputFormat: String = "jpg"): ThumbnailResult {
        val format = normalizeDerivedFormat(outputFormat)
        val playType = PlayTypeAnalyzer.resolve(src)
        return when (src.extension.lowercase()) {
            "jpeg", "jpg" -> {
                val (resolutionWidth, resolutionHeight) = getImageDimension(src)
                if(resolutionWidth * resolutionHeight <= resizeArea) {
                    ThumbnailResult(null, resolutionWidth, resolutionHeight, null, playType)
                }else{
                    val (targetWidth, targetHeight) = targetThumbnailSize(resolutionWidth, resolutionHeight, resizeArea)
                    val output = Fs.temp(format)
                    try {
                        if(format == "jpg") {
                            Thumbnails.of(src).size(targetWidth, targetHeight).outputQuality(0.9).toFile(output)
                        }else{
                            generateWebpFromRasterImage(src, output, targetWidth, targetHeight, flatten = false)
                        }
                    }catch (e: Throwable) {
                        output.delete()
                        throw e
                    }
                    ThumbnailResult(output, resolutionWidth, resolutionHeight, null, playType)
                }
            }
            "png", "gif" -> {
                val (resolutionWidth, resolutionHeight) = getImageDimension(src)
                val (targetWidth, targetHeight) = targetThumbnailSize(resolutionWidth, resolutionHeight, resizeArea)
                val output = Fs.temp(format)
                try {
                    if(format == "jpg") generateJpegFromRasterImage(src, output, targetWidth, targetHeight)
                    else generateWebpFromRasterImage(src, output, targetWidth, targetHeight, flatten = true)
                }catch (e: Throwable) {
                    output.delete()
                    throw e
                }
                ThumbnailResult(output, resolutionWidth, resolutionHeight, null, playType)
            }
            "webp" -> {
                val (resolutionWidth, resolutionHeight) = getImageDimension(src)
                if(playType == PlayType.STATIC && resolutionWidth * resolutionHeight <= resizeArea) {
                    ThumbnailResult(null, resolutionWidth, resolutionHeight, null, playType)
                }else{
                    val (targetWidth, targetHeight) = targetThumbnailSize(resolutionWidth, resolutionHeight, resizeArea)
                    val output = Fs.temp(format)
                    try {
                        if(format == "jpg") generateJpegFromRasterImage(src, output, targetWidth, targetHeight)
                        else generateWebpFromRasterImage(src, output, targetWidth, targetHeight, flatten = true)
                    }catch (e: Throwable) {
                        output.deleteIfExists()
                        try {
                            if(format == "jpg") generateJpegFromImageWithFfmpeg(src, output, targetWidth, targetHeight)
                            else generateWebpFromImageWithFfmpeg(src, output, targetWidth, targetHeight)
                        }catch (e2: Throwable) {
                            output.deleteIfExists()
                            throw e2
                        }
                    }
                    ThumbnailResult(output, resolutionWidth, resolutionHeight, null, playType)
                }
            }
            "mp4", "webm", "ogv" -> {
                val media = MultimediaObject(src)
                val videoDuration = media.info.duration.takeIf { it >= 0 }
                val resolutionWidth = media.info.video.size.width
                val resolutionHeight = media.info.video.size.height
                val time = (media.info.duration * 0.25).toLong()

                val jpeg = Fs.temp("jpg")
                try {
                    if(resolutionWidth * resolutionHeight > resizeArea) {
                        val nh = sqrt(resizeArea.toDouble() * resolutionWidth / resolutionHeight)
                        val nw = nh * resolutionWidth / resolutionHeight
                        ScreenExtractor().renderOneImage(media, nw.toInt(), nh.toInt(), time, jpeg, 1, true)
                    }else{
                        ScreenExtractor().renderOneImage(media, -1, -1, time, jpeg, 1, true)
                    }
                }catch (e: Throwable) {
                    jpeg.delete()
                    throw e
                }
                if(!jpeg.exists()) {
                    throw RuntimeException("File $src render thumbnail failed. Final file not exist.")
                }

                val output = if(format == "jpg") jpeg else {
                    val webp = Fs.temp("webp")
                    try {
                        encodeWebp(jpeg, webp)
                        webp
                    }catch (e: Throwable) {
                        webp.deleteIfExists()
                        throw e
                    }finally {
                        jpeg.deleteIfExists()
                    }
                }

                ThumbnailResult(output, resolutionWidth, resolutionHeight, videoDuration, playType)
            }
            else -> throw be(IllegalFileExtensionError(src.extension))
        }
    }

    fun normalizeDerivedFormat(format: String?): String {
        return if(format.equals("webp", ignoreCase = true)) "webp" else "jpg"
    }

    /**
     * 静态 jpeg、静态 webp 可以直接充当缩略图或示意图。png 需要有损派生图，动态图不能直接复用。
     */
    fun originalCanServeAsDerived(extension: String, playType: PlayType): Boolean {
        if(playType != PlayType.STATIC) return false
        return when(extension.lowercase()) {
            "jpeg", "jpg", "webp" -> true
            else -> false
        }
    }

    /**
     * 将原文件的格式转换为目标格式。
     * PNG、JPEG 可以互转，也可以转为 WEBP。WEBP 可以转为 JPEG。
     */
    fun convertFormat(src: File, outputFormat: String): File? {
        val sourceExt = src.extension.lowercase()
        val targetExt = when(outputFormat.lowercase()) {
            "jpeg", "jpe" -> "jpg"
            else -> outputFormat.lowercase()
        }
        return when {
            sourceExt in listOf("jpg", "jpeg", "png") && targetExt in listOf("jpg", "png") -> convertRasterFormat(src, targetExt)
            sourceExt in listOf("jpg", "jpeg", "png") && targetExt == "webp" -> convertRasterToWebp(src)
            sourceExt == "webp" && targetExt == "jpg" -> decodeWebpToTempJpeg(src)
            else -> null
        }
    }

    private fun convertRasterFormat(src: File, outputFormat: String): File {
        val (resolutionWidth, resolutionHeight) = getImageDimension(src)
        val source = Thumbnails.of(src).outputFormat(outputFormat)
        val output = Fs.temp(outputFormat)
        try {
            if(outputFormat.equals("jpg", ignoreCase = true)) source.outputQuality(0.92)
            source.scale(1.0).addFilter(Canvas(resolutionWidth, resolutionHeight, Positions.CENTER, BACKGROUND_COLOR)).toFile(output)
        }catch (e: Throwable) {
            output.delete()
            throw e
        }
        return output
    }

    /**
     * PNG/JPEG 转为有损 WEBP。保留 alpha，质量对齐 JPEG 转换使用的 0.92。
     */
    private fun convertRasterToWebp(src: File): File {
        val output = Fs.temp("webp")
        try {
            val video = VideoAttributes().apply {
                setCodec("libwebp")
                setQuality(90)
                setPixelFormat("yuva420p")
            }
            val attrs = EncodingAttributes().apply {
                setOutputFormat("webp")
                setVideoAttributes(video)
            }
            Encoder().encode(MultimediaObject(src), output, attrs)
        }catch (e: Throwable) {
            output.deleteIfExists()
            throw e
        }
        return output
    }

    /**
     * 将 WebP 解码为临时 JPG 文件，供指纹计算等后续处理使用。
     * ImageIO 失败时回退到 ffmpeg。
     */
    internal fun decodeWebpToTempJpeg(src: File): File {
        val (resolutionWidth, resolutionHeight) = getImageDimension(src)
        val output = Fs.temp("jpg")
        try {
            generateJpegFromRasterImage(src, output, resolutionWidth, resolutionHeight)
        }catch (e: Throwable) {
            output.deleteIfExists()
            generateJpegFromImageWithFfmpeg(src, output, resolutionWidth, resolutionHeight)
        }
        return output
    }

    private fun targetThumbnailSize(resolutionWidth: Int, resolutionHeight: Int, resizeArea: Int): Pair<Int, Int> {
        return if(resolutionWidth * resolutionHeight > resizeArea) {
            val nh = sqrt(resizeArea.toDouble() * resolutionWidth / resolutionHeight)
            val nw = nh * resolutionWidth / resolutionHeight
            Pair(nw.toInt(), nh.toInt())
        }else{
            Pair(resolutionWidth, resolutionHeight)
        }
    }

    private fun generateJpegFromRasterImage(src: File, output: File, width: Int, height: Int) {
        Thumbnails.of(src).outputFormat("JPG")
            .size(width, height)
            .addFilter(Canvas(width, height, Positions.CENTER, BACKGROUND_COLOR))
            .outputQuality(0.9)
            .toFile(output)
    }

    /**
     * 先得到与 JPEG 缩略图相同的缩放结果，再编码为有损 WebP。质量 90，对齐现有 JPEG 的 0.9。
     */
    private fun generateWebpFromRasterImage(src: File, output: File, width: Int, height: Int, flatten: Boolean) {
        val png = Fs.temp("png")
        try {
            val thumb = Thumbnails.of(src).outputFormat("PNG").size(width, height)
            if(flatten) thumb.addFilter(Canvas(width, height, Positions.CENTER, BACKGROUND_COLOR))
            thumb.toFile(png)
            encodeWebp(png, output)
        }finally {
            png.deleteIfExists()
        }
    }

    private fun encodeWebp(src: File, output: File) {
        val video = VideoAttributes().apply {
            setCodec("libwebp")
            setQuality(90)
            setPixelFormat("yuv420p")
        }
        val attrs = EncodingAttributes().apply {
            setOutputFormat("webp")
            setVideoAttributes(video)
        }
        Encoder().encode(MultimediaObject(src), output, attrs)
    }

    private fun generateWebpFromImageWithFfmpeg(src: File, output: File, width: Int, height: Int) {
        val size = VideoSize(width, height)
        val video = VideoAttributes().apply {
            setCodec("libwebp")
            setQuality(90)
            addFilter(ScaleFilter(size, ForceOriginalAspectRatio.DECREASE))
            addFilter(PadFilter(size))
        }
        val attrs = EncodingAttributes().apply {
            setOutputFormat("webp")
            setVideoAttributes(video)
        }
        Encoder().encode(MultimediaObject(src), output, attrs)
    }

    /**
     * TwelveMonkeys 对部分 VP8L 无损/带 Alpha 的 WebP 解码存在缺陷，在 ImageIO 失败时回退到 ffmpeg。
     */
    private fun generateJpegFromImageWithFfmpeg(src: File, output: File, width: Int, height: Int) {
        val size = VideoSize(width, height)
        val video = VideoAttributes().apply {
            setCodec("mjpeg")
            setQuality(5)
            addFilter(ScaleFilter(size, ForceOriginalAspectRatio.DECREASE))
            addFilter(PadFilter(size))
        }
        val attrs = EncodingAttributes().apply {
            setOutputFormat("image2")
            setVideoAttributes(video)
            setOffset(0f)
            setDuration(0.04f)
        }
        Encoder().encode(MultimediaObject(src), output, attrs)
    }

    /**
     * 获取图像的分辨率。直接ImageIO.read的操作太费时了。
     * 该算法来自 https://stackoverflow.com/questions/672916/how-to-get-image-height-and-width-using-java
     * 不过，该算法虽简洁通用，但还不能保证覆盖全部情况。当无法读取时，回退到ImageIO读取。
     */
    private fun getImageDimension(imgFile: File): Pair<Int, Int> {
        val suffix = imgFile.name.substringAfterLast('.')
        for (reader in ImageIO.getImageReadersBySuffix(suffix)) {
            try {
                reader.input = FileImageInputStream(imgFile)
                val width = reader.getWidth(reader.minIndex)
                val height = reader.getHeight(reader.minIndex)
                return Pair(width, height)
            } catch (e: IOException) {
                //skip
            } finally {
                reader.dispose()
            }
        }

        val bufferedImage = ImageIO.read(imgFile)
            ?: throw IOException("Failed to read image: ${imgFile.absolutePath}")
        return Pair(bufferedImage.width, bufferedImage.height)
    }

    data class ThumbnailResult(val thumbnailFile: File?, val resolutionWidth: Int, val resolutionHeight: Int, val videoDuration: Long?, val playType: PlayType)
}