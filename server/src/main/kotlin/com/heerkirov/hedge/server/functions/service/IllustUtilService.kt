package com.heerkirov.hedge.server.functions.service

import com.heerkirov.hedge.server.components.appdata.AppDataManager
import com.heerkirov.hedge.server.components.backend.similar.Fingerprint
import com.heerkirov.hedge.server.components.database.DataRepository
import com.heerkirov.hedge.server.components.database.transaction
import com.heerkirov.hedge.server.dao.*
import com.heerkirov.hedge.server.dto.form.IllustBatchUpdateForm
import com.heerkirov.hedge.server.dto.form.OrganizationSituationApplyForm
import com.heerkirov.hedge.server.dto.form.OrganizationSituationForm
import com.heerkirov.hedge.server.dto.res.*
import com.heerkirov.hedge.server.enums.IllustModelType
import com.heerkirov.hedge.server.functions.manager.IllustManager
import com.heerkirov.hedge.server.model.Illust
import com.heerkirov.hedge.server.utils.*
import com.heerkirov.hedge.server.utils.DateTime.toInstant
import com.heerkirov.hedge.server.utils.business.filePathFrom
import com.heerkirov.hedge.server.utils.types.optOf
import org.ktorm.dsl.*
import org.ktorm.entity.filter
import org.ktorm.entity.sequenceOf
import org.ktorm.entity.toList
import java.time.Instant

class IllustUtilService(private val appdata: AppDataManager, private val data: DataRepository, private val illustManager: IllustManager) {
    /**
     * 查询一组illust的collection所属情况，列出这些illust已经属于的所有collection，以及按照时间分区划分，来提示是否需要集中时间分区。
     * 这个工具API一般用于创建collection或向collection添加图像之前，对内容列表校验，以提示用户如何创建collection或添加图像。
     */
    fun getCollectionSituation(illustIds: List<Int>, exampleCount: Int = 5): List<CollectionSituationRes> {
        val illusts = data.db.sequenceOf(Illusts).filter { it.id inList illustIds }.toList()
        val collectionResult = illusts.filter { it.type == IllustModelType.COLLECTION }
        val imageWithParentResult = illusts.filter { it.type == IllustModelType.IMAGE_WITH_PARENT }

        val collectionResultIds = collectionResult.asSequence().map { it.id }.toSet()
        val imageResultParentIds = imageWithParentResult.asSequence().map { it.parentId!! }.filter { it !in collectionResultIds }.toSet()
        val imageParentResult = data.db.sequenceOf(Illusts).filter { (it.id inList imageResultParentIds) and (it.type eq IllustModelType.COLLECTION) }.toList()

        val images = illusts.asSequence()
            .filter { it.type == IllustModelType.IMAGE }.sortedBy { it.orderTime }.toList()
            .let {
                val files = data.db.from(Illusts)
                    .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
                    .select(Illusts.id, FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
                    .where { (Illusts.id inList it.map(Illust::id)) and (Illusts.type eq IllustModelType.IMAGE) }
                    .map { row ->
                        val itemId = row[Illusts.id]!!
                        val filePath = filePathFrom(row)
                        IllustSimpleRes(itemId, filePath)
                    }.associateBy(IllustSimpleRes::id)
                it.map { i -> i to files[i.id]!! }
            }
        val collections = (collectionResult.asSequence() + imageParentResult.asSequence())
            .sortedBy { it.orderTime }
            .map {
                val examples = data.db.from(Illusts)
                    .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
                    .select(Illusts.id, Illusts.type, Illusts.exportedScore, Illusts.favorite, Illusts.tagme, Illusts.orderTime,
                        FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
                    .where { (Illusts.parentId eq it.id) and (Illusts.type eq IllustModelType.IMAGE_WITH_PARENT) }
                    .orderBy(Illusts.orderTime.asc())
                    .limit(exampleCount)
                    .map { row ->
                        val itemId = row[Illusts.id]!!
                        val filePath = filePathFrom(row)
                        IllustSimpleRes(itemId, filePath)
                    }

                val belongs = imageWithParentResult
                    .filter { image -> image.parentId == it.id }
                    .map { image -> image.id }
                    .letIf(it.id in collectionResultIds) { l -> l + it.id }

                it to CollectionSituationRes.Collection(it.id, it.cachedChildrenCount, it.orderTime.toInstant(), examples, belongs)
            }
            .toList()

        //启用此选项时，将按时间分区分割结果
        return if(appdata.setting.meta.centralizeCollection) {
            (collectionResult.asSequence().map { it.partitionTime } + imageParentResult.asSequence().map { it.partitionTime } + images.asSequence().map { (i, _) -> i.partitionTime })
                .distinct()
                .sorted()
                .map { pt ->
                    val partitionedImages = images.filter { (i, _) -> i.partitionTime == pt }.map { (_, i) -> i }
                    val partitionedCollections = collections.filter { (i, _) -> i.partitionTime == pt }.map { (_, c) -> c }
                    CollectionSituationRes(pt, partitionedCollections, partitionedImages)
                }
                .toList()
        }else{
            listOf(CollectionSituationRes(null, collections.map { (_, c) -> c }, images.map { (_, i) -> i }))
        }
    }

    /**
     * 查询一组illust中，所有的image和collection下属的image。同时，列出每个image的所属集合。
     * 这个工具API一般用于拖放illusts后，对内容列表做整体解析。
     */
    fun getImageSituation(illustIds: List<Int>): List<ImageSituationRes> {
        data class Row(val id: Int, val type: IllustModelType, val parentId: Int?, val childrenCount: Int?, val orderTime: Instant, val filePath: FilePath)
        data class ChildrenRow(val id: Int, val parentId: Int, val orderTime: Instant, val filePath: FilePath)
        //先根据id列表把所有的illust查询出来, 然后从中分离collection, image, image_with_parent
        val rows = data.db.from(Illusts)
            .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
            .select(Illusts.id, Illusts.type, Illusts.parentId, Illusts.orderTime, Illusts.cachedChildrenCount, FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
            .where { Illusts.id inList illustIds }
            .map { row ->
                val filePath = filePathFrom(row)
                Row(row[Illusts.id]!!, row[Illusts.type]!!, row[Illusts.parentId], row[Illusts.cachedChildrenCount], row[Illusts.orderTime]!!.toInstant(), filePath)
            }
            .groupBy { it.type }
        val collectionRows = rows.getOrDefault(IllustModelType.COLLECTION, emptyList())
        val imageRows = rows.getOrDefault(IllustModelType.IMAGE, emptyList())
        val imageWithParentRows = rows.getOrDefault(IllustModelType.IMAGE_WITH_PARENT, emptyList())

        //对于collection，查询下属的所有children
        val childrenRows = data.db.from(Illusts)
            .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
            .select(Illusts.id, Illusts.parentId, Illusts.orderTime, FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
            .where { (Illusts.parentId inList collectionRows.map { it.id }) and (Illusts.type eq IllustModelType.IMAGE_WITH_PARENT) }
            .map { row ->
                val filePath = filePathFrom(row)
                ChildrenRow(row[Illusts.id]!!, row[Illusts.parentId]!!, row[Illusts.orderTime]!!.toInstant(), filePath)
            }

        //查询image_with_parent类图像的parent信息。查询时排除collection已有的项
        val imageWithParentIds = imageWithParentRows.asSequence().map { it.parentId!! }.toSet() - collectionRows.asSequence().map { it.id }.toSet()
        val parentsOfImages = data.db.from(Illusts)
            .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
            .select(Illusts.id, Illusts.cachedChildrenCount, FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
            .where { (Illusts.id inList imageWithParentIds) and (Illusts.type eq IllustModelType.COLLECTION) }
            .associate {
                val id = it[Illusts.id]!!
                val filePath = filePathFrom(it)
                id to IllustParent(id, filePath, it[Illusts.cachedChildrenCount]!!)
            }
        //将collection转换为children类图像的parent信息
        val parentsOfChildren = collectionRows.associate { it.id to IllustParent(it.id, it.filePath, it.childrenCount!!) }
        //联立成完全的parent查询表
        val allParents = parentsOfImages + parentsOfChildren

        //将childrenRows和imageRows组合编排成结果集
        val childrenResult = childrenRows.asSequence().map { ImageSituationRes(it.id, it.filePath, it.orderTime, allParents[it.parentId]) }
        val imageResult = imageRows.asSequence().map { ImageSituationRes(it.id, it.filePath, it.orderTime, null) }
        val imageWithParentResult = imageWithParentRows.asSequence().map { ImageSituationRes(it.id, it.filePath, it.orderTime, allParents[it.parentId]) }

        return (childrenResult + imageResult + imageWithParentResult).distinctBy { it.id }.sortedBy { it.orderTime }.toList()
    }

    /**
     * 查询一组illust对目标book的所属情况。列出所有展开后的images，并点出哪些image已属于此book。
     */
    fun getBookSituation(illustIds: List<Int>, bookId: Int, onlyExists: Boolean): List<BookSituationRes> {
        val result = getBookOrFolderSituationCommons(illustIds)

        //从book中查询已存在的项
        val resultIds = result.map { it.first }
        val exists = data.db.from(BookImageRelations).select(BookImageRelations.imageId, BookImageRelations.ordinal)
            .where { (BookImageRelations.bookId eq bookId) and (BookImageRelations.imageId inList resultIds) }
            .map { Pair(it[BookImageRelations.imageId]!!, it[BookImageRelations.ordinal]!!) }
            .toMap()

        return result.map { BookSituationRes(it.first, it.second, exists[it.first]) }.letIf(onlyExists) { it.filter { r -> r.ordinal != null } }
    }

    /**
     * 查询一组illust对目标folder的所属情况。列出所有展开后的images，并点出哪些image已属于此folder。
     */
    fun getFolderSituation(illustIds: List<Int>, folderId: Int, onlyExists: Boolean): List<FolderSituationRes> {
        val result = getBookOrFolderSituationCommons(illustIds)

        //从folder中查询已存在的项
        val resultIds = result.map { it.first }
        val exists = data.db.from(FolderImageRelations).select(FolderImageRelations.imageId, FolderImageRelations.ordinal)
            .where { (FolderImageRelations.folderId eq folderId) and (FolderImageRelations.imageId inList resultIds) }
            .map { Pair(it[FolderImageRelations.imageId]!!, it[FolderImageRelations.ordinal]!!) }
            .toMap()

        return result.map { FolderSituationRes(it.first, it.second, exists[it.first]) }.letIf(onlyExists) { it.filter { r -> r.ordinal != null } }
    }

    /**
     * 对一组illust进行智能整理。整理的基本原则是将相似项划分为一个集合，搭配有一些其他的分组选项使用。
     * 此方法仅返回分组结果，分组的实施需要手动完成。
     * @return 多个组，每个组包含多个图像，用以指示哪些图像需要被成组。有些图像还带有orderTime，用以指示需要设置此图像的排序时间。
     */
    fun getOrganizationSituation(form: OrganizationSituationForm): List<List<OrganizationSituationRes>> {
        data class Row(val id: Int, val fileName: String, val filePath: FilePath, val fingerprint: Fingerprint, val sourceSortablePath: SourceSortablePath?, val orderTime: Long, var newOrderTime: Long? = null) : Comparable<Row> {
            override fun compareTo(other: Row): Int = if(this.sourceSortablePath != null && other.sourceSortablePath != null) this.sourceSortablePath.compareTo(other.sourceSortablePath) else this.fileName.compareTo(other.fileName)
        }

        val illusts = data.db.from(Illusts)
            .innerJoin(FileFingerprints, FileFingerprints.fileId eq Illusts.fileId)
            .innerJoin(FileRecords, FileRecords.id eq Illusts.fileId)
            .leftJoin(SourceDatas, Illusts.sourceDataId eq SourceDatas.id)
            .select(Illusts.id, Illusts.orderTime, SourceDatas.publishTime,
                Illusts.sourceSite, Illusts.sourceId, Illusts.sortableSourceId, Illusts.sourcePart, Illusts.sourcePartName,
                FileRecords.id, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType, FileRecords.extension, FileRecords.block, FileRecords.originFilename,
                FileFingerprints.dHash, FileFingerprints.pHash, FileFingerprints.pHashSimple, FileFingerprints.dHashSimple)
            .where { (Illusts.type eq IllustModelType.IMAGE and (Illusts.id inList form.illustIds)) or ((Illusts.type eq IllustModelType.IMAGE_WITH_PARENT and (Illusts.parentId inList form.illustIds))) }
            .orderBy(Illusts.orderTime.asc())
            .map {
                val filePath = filePathFrom(it)
                val fileName = it[FileRecords.originFilename]!!
                val s = if(it[Illusts.sourceSite] != null && it[Illusts.sourceId] != null) SourceSortablePath(it[Illusts.sourceSite]!!, it[Illusts.sourceId]!!, it[Illusts.sortableSourceId], it[Illusts.sourcePart], it[SourceDatas.publishTime]) else null
                val f = Fingerprint(it[FileFingerprints.pHashSimple]!!, it[FileFingerprints.dHashSimple]!!, it[FileFingerprints.pHash]!!, it[FileFingerprints.dHash]!!)
                Row(it[Illusts.id]!!, fileName, filePath, f, s, it[Illusts.orderTime]!!)
            }

        val sortedIllusts = when(form.organizeMode) {
            OrganizationSituationForm.OrganizationMode.FULL_SORT_ORGANIZE -> illusts.sorted()
            OrganizationSituationForm.OrganizationMode.FULL_ORGANIZE,
            OrganizationSituationForm.OrganizationMode.PARTIAL_ORGANIZE -> illusts
            OrganizationSituationForm.OrganizationMode.PARTIAL_SORT_ORGANIZE,
            OrganizationSituationForm.OrganizationMode.SAME_SOURCE_ORGANIZE -> {
                //以每个聚类的平均中心为基础顺序，进行聚类排序
                //收集所有位置信息
                val categoryData = mutableMapOf<String, Pair<MutableList<Int>, MutableList<Row>>>()
                illusts.forEachIndexed { index, row ->
                    //聚类直接使用 source site & id 拼接成字符串。没有来源信息的统一使用空串作为其聚类
                    val category = if(row.sourceSortablePath != null) "${row.sourceSortablePath.sourceSite}_${row.sourceSortablePath.sortableSourceId}" else ""
                    val (positions, items) = categoryData.getOrPut(category) { Pair(mutableListOf(), mutableListOf()) }
                    positions.add(index)
                    items.add(row)
                }

                //计算所有聚类的中心位置
                val categoryCenter = mutableMapOf<String, Double>()
                categoryData.forEach { (category, data) ->
                    categoryCenter[category] = data.first.average()
                }

                //按中心位置排序聚类
                val sortedCategories = categoryCenter.keys.sortedBy { category -> categoryCenter[category] }

                //构建结果
                buildList {
                    sortedCategories.forEach { category ->
                        val groupItems = categoryData[category]!!.second
                        // 组内排序
                        addAll(groupItems.sorted())
                    }
                }
            }
        }
        val groupedIllusts = when(form.organizeMode) {
            OrganizationSituationForm.OrganizationMode.FULL_SORT_ORGANIZE,
            OrganizationSituationForm.OrganizationMode.PARTIAL_SORT_ORGANIZE,
            OrganizationSituationForm.OrganizationMode.PARTIAL_ORGANIZE -> {
                //合并邻近相似项，每个项都只和它上一个项进行相似度比对，相似加入同组，不相似开辟新组
                val groups = mutableListOf<MutableList<Row>>()
                for (illust in sortedIllusts) {
                    if(groups.isEmpty() || Similarity.matchSimilarity(groups.last().last().fingerprint, illust.fingerprint) <= 0) {
                        groups.add(mutableListOf(illust))
                    }else{
                        groups.last().add(illust)
                    }
                }
                groups
            }
            OrganizationSituationForm.OrganizationMode.FULL_ORGANIZE -> {
                //合并相似项，进行二重循环以找出序列中的所有相似项分组
                val groups = mutableListOf<MutableList<Row>>()
                val flag = sortedIllusts.indices.map { true }.toMutableList()
                for(i in sortedIllusts.indices) {
                    if(flag[i]) {
                        flag[i] = false
                        val illust = sortedIllusts[i]
                        val group = mutableListOf(illust)
                        for(j in (i + 1) until sortedIllusts.size) {
                            if(flag[j] && Similarity.matchSimilarity(illust.fingerprint, sortedIllusts[j].fingerprint) > 0) {
                                flag[j] = false
                                group.add(sortedIllusts[j])
                            }
                        }
                        groups.add(group)
                    }
                }
                groups
            }
            OrganizationSituationForm.OrganizationMode.SAME_SOURCE_ORGANIZE -> {
                //合并邻近相同来源的项，当 source site | id 不同时开辟新组
                val groups = mutableListOf<MutableList<Row>>()
                for (illust in sortedIllusts) {
                    if(groups.isEmpty() || groups.last().last().sourceSortablePath?.sourceSite != illust.sourceSortablePath?.sourceSite || groups.last().last().sourceSortablePath?.sourceId != illust.sourceSortablePath?.sourceId) {
                        groups.add(mutableListOf(illust))
                    }else{
                        groups.last().add(illust)
                    }
                }
                groups
            }
        }

        val orderTimeSeq = illusts.map { it.orderTime }.sorted().iterator()
        for (group in groupedIllusts) {
            for (illust in group) {
                val ot = orderTimeSeq.next()
                illust.newOrderTime = if(ot != illust.orderTime) ot else null
            }
        }

        return groupedIllusts.map { group -> group.map { OrganizationSituationRes(it.id, it.filePath, it.orderTime.toInstant(), it.newOrderTime?.toInstant()) } }
    }

    /**
     * 应用一组智能整理。
     */
    fun applyOrganizationSituation(form: OrganizationSituationApplyForm) {
        data.db.transaction {
            //首先提取所有newOrderTime，按照旧orderTime排序后提交batch update
            val newOrderTimeMap = form.groups.flatten().filter { it.newOrderTime != null }.associate { it.id to it.newOrderTime!! }
            val (newOrderTimeIds, newOrderTimeList) = data.db.from(Illusts)
                .select(Illusts.id, Illusts.orderTime)
                .where { Illusts.id inList newOrderTimeMap.keys }
                .orderBy(Illusts.orderTime.asc())
                .map { Pair(it[Illusts.id]!!, newOrderTimeMap[it[Illusts.id]]!!) }
                .unzip()
            illustManager.bulkUpdate(IllustBatchUpdateForm(target = newOrderTimeIds, orderTimeList = optOf(newOrderTimeList)))
            //然后按照组，对于每个size>1的组，为其创建新集合
            for (group in form.groups) {
                if(group.size > 1) {
                    val illustIds = group.map { it.id }
                    val specifyPartitionTime = if(appdata.setting.meta.centralizeCollection) {
                        //在开启此选项时，需要计算新的partitionTime。若同组的所有illust都在同一个partitionTime下，则不需要此参数；否则，选择数量最多的一个partitionTime
                        val illusts = data.db.from(Illusts)
                            .select(Illusts.id, Illusts.orderTime, Illusts.partitionTime)
                            .where { Illusts.id inList illustIds }
                            .map { Triple(it[Illusts.id]!!, it[Illusts.orderTime]!!, it[Illusts.partitionTime]!!) }
                        val count = illusts.map { (_, _, pt) -> pt }.duplicateCount()
                        if(count.size > 1) {
                            count.entries.maxBy { it.value }.key
                        }else{
                            null
                        }
                    }else null
                    illustManager.newCollection(illustIds, "", null, null, null, specifyPartitionTime)
                }
            }
        }
    }

    /**
     * getFolderSituation|getBookSituation的公共代码部分。
     */
    private fun getBookOrFolderSituationCommons(illustIds: List<Int>): List<Pair<Int, FilePath>> {
        data class Row(val id: Int, val type: IllustModelType, val filePath: FilePath)
        data class ChildrenRow(val id: Int, val filePath: FilePath)
        //先根据id列表把所有的illust查询出来, 然后从中分离collection和image
        val (collectionRows, imageRows) = data.db.from(Illusts)
            .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
            .select(Illusts.id, Illusts.type, Illusts.parentId, Illusts.orderTime, Illusts.cachedChildrenCount, FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
            .where { Illusts.id inList illustIds }
            .map { row ->
                val filePath = filePathFrom(row)
                Row(row[Illusts.id]!!, row[Illusts.type]!!, filePath)
            }
            .filterInto { it.type == IllustModelType.COLLECTION }

        //对于collection，查询下属的所有children
        val childrenRows = data.db.from(Illusts)
            .innerJoin(FileRecords, Illusts.fileId eq FileRecords.id)
            .select(Illusts.id, Illusts.parentId, Illusts.orderTime, FileRecords.id, FileRecords.block, FileRecords.extension, FileRecords.status, FileRecords.thumbnailExtension, FileRecords.sampleExtension, FileRecords.playType)
            .where { (Illusts.parentId inList collectionRows.map { it.id }) and (Illusts.type eq IllustModelType.IMAGE_WITH_PARENT) }
            .map { row ->
                val filePath = filePathFrom(row)
                ChildrenRow(row[Illusts.id]!!, filePath)
            }

        //将childrenRows和imageRows组合编排成结果集
        val childrenResult = childrenRows.asSequence().map { Pair(it.id, it.filePath) }
        val imageResult = imageRows.asSequence().map { Pair(it.id, it.filePath) }
        return (childrenResult + imageResult).distinctBy { it.first }.toList()
    }
}