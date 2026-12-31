package com.heerkirov.hedge.server.library.form

import com.heerkirov.hedge.server.dto.filter.IllustQueryFilter
import com.heerkirov.hedge.server.dto.filter.IllustQueryType
import com.heerkirov.hedge.server.dto.filter.ImportFilter
import com.heerkirov.hedge.server.dto.filter.MetaKeywordsFilter
import com.heerkirov.hedge.server.dto.filter.SourceDataQueryFilter
import com.heerkirov.hedge.server.dto.filter.TopicFilter
import com.heerkirov.hedge.server.enums.MetaType
import com.heerkirov.hedge.server.enums.SourceEditStatus
import com.heerkirov.hedge.server.enums.TagAddressType
import com.heerkirov.hedge.server.enums.TagTopicType
import com.heerkirov.hedge.server.exceptions.BusinessException
import com.heerkirov.hedge.server.model.Illust
import com.heerkirov.hedge.server.utils.types.OrderItem
import java.time.Instant
import java.time.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNull

class QueryParserTest {
    data class ScalarFilter(
        val text: String? = null,
        val number: Int? = null,
        val longNumber: Long? = null,
        val flag: Boolean? = null,
        val ratio: Double? = null,
        val weight: Float? = null,
        val instant: Instant? = null,
        val date: LocalDate? = null,
        val type: TagAddressType? = null
    )

    data class ListFilter(
        val tags: List<Int>? = null,
        val status: List<TagTopicType>? = null,
        val names: List<String>? = null
    )

    data class RequiredFilter(val type: TagAddressType, val imageId: Int)

    data class LimitFilter(@Limit(10) val limit: Int, @Offset val offset: Int, @Search val search: String?)

    data class OrderFilter(
        @Order(options = ["id", "name"]) val order: List<OrderItem>? = null
    )

    data class CompositionFilter(val tagme: Illust.Tagme? = null)

    @Test
    fun parseScalarAndSpecialParameters() {
        val empty = parseFilter(LimitFilter::class, emptyMap())
        assertEquals(10, empty.limit)
        assertEquals(0, empty.offset)
        assertNull(empty.search)

        val invalidLimit = parseFilter(LimitFilter::class, mapOf("limit" to listOf("x"), "offset" to listOf("y"), "search" to listOf("")))
        assertEquals(10, invalidLimit.limit)
        assertEquals(0, invalidLimit.offset)
        assertEquals("", invalidLimit.search)

        val filled = parseFilter(
            ScalarFilter::class,
            mapOf(
                "text" to listOf(" hello "),
                "number" to listOf("7"),
                "longNumber" to listOf("9999999999"),
                "flag" to listOf("TRUE"),
                "ratio" to listOf("1.5"),
                "weight" to listOf("2.25"),
                "instant" to listOf("2020-01-02T03:04:05Z"),
                "date" to listOf("2020-01-02"),
                "type" to listOf("tag")
            )
        )
        assertEquals(" hello ", filled.text)
        assertEquals(7, filled.number)
        assertEquals(9999999999L, filled.longNumber)
        assertEquals(true, filled.flag)
        assertEquals(1.5, filled.ratio)
        assertEquals(2.25f, filled.weight)
        assertEquals(Instant.parse("2020-01-02T03:04:05Z"), filled.instant)
        assertEquals(LocalDate.parse("2020-01-02"), filled.date)
        assertEquals(TagAddressType.TAG, filled.type)

        val falseFlag = parseFilter(ScalarFilter::class, mapOf("flag" to listOf("1")))
        assertEquals(false, falseFlag.flag)
    }

    @Test
    fun parseListOrderAndComposition() {
        val comma = parseFilter(ListFilter::class, mapOf("tags" to listOf("1, 2,3"), "status" to listOf("unknown,NODE"), "names" to listOf("a, b")))
        assertEquals(listOf(1, 2, 3), comma.tags)
        assertEquals(listOf(TagTopicType.UNKNOWN, TagTopicType.NODE), comma.status)
        assertEquals(listOf("a", "b"), comma.names)

        val brackets = parseFilter(ListFilter::class, mapOf("tags[]" to listOf("1", "2")))
        assertEquals(listOf(1, 2), brackets.tags)

        val both = parseFilter(ListFilter::class, mapOf("tags" to listOf("1"), "tags[]" to listOf("2")))
        assertEquals(listOf(1, 2), both.tags)

        val order = parseFilter(OrderFilter::class, mapOf("order" to listOf("-name,+id")))
        assertEquals(listOf(OrderItem("name", desc = true), OrderItem("id", desc = false)), order.order)

        val compositionPair = parseFilter(CompositionFilter::class, mapOf("tagme" to listOf("TAG", "AUTHOR")))
        assertEquals(Illust.Tagme.TAG + Illust.Tagme.AUTHOR, compositionPair.tagme)
    }

    @Test
    fun parseRealFilters() {
        val query = parseFilter(
            IllustQueryFilter::class,
            mapOf(
                "type" to listOf("IMAGE"),
                "query" to listOf(""),
                "order" to listOf("-score,+id"),
                "favorite" to listOf("false"),
                "partition" to listOf("2020-01-02")
            )
        )
        assertEquals(500, query.limit)
        assertEquals(0, query.offset)
        assertEquals("", query.query)
        assertEquals(IllustQueryType.IMAGE, query.type)
        assertEquals(false, query.favorite)
        assertEquals(LocalDate.parse("2020-01-02"), query.partition)
        assertEquals(listOf(OrderItem("score", desc = true), OrderItem("id", desc = false)), query.order)

        val imported = parseFilter(ImportFilter::class, emptyMap())
        assertEquals(listOf(OrderItem("id", desc = false)), imported.order)
        assertEquals(false, imported.deleted)

        val keywords = parseFilter(MetaKeywordsFilter::class, mapOf("tagType" to listOf("TAG")))
        assertEquals(10, keywords.limit)
        assertEquals(MetaType.TAG, keywords.tagType)
        assertNull(keywords.search)

        val topic = parseFilter(TopicFilter::class, mapOf("type" to listOf("node")))
        assertEquals(TagTopicType.NODE, topic.type)

        val source = parseFilter(
            SourceDataQueryFilter::class,
            mapOf("status" to listOf("edited,ERROR"), "site" to listOf("a,b"))
        )
        assertEquals(listOf(SourceEditStatus.EDITED, SourceEditStatus.ERROR), source.status)
        assertEquals(listOf("a", "b"), source.site)
    }

    @Test
    fun rejectQueryErrors() {
        assertBusiness("PARAM_REQUIRED", "Param 'type' is required.", "type") {
            parseFilter(RequiredFilter::class, mapOf("imageId" to listOf("1")))
        }
        assertBusiness("PARAM_REQUIRED", "Param 'type' is required.", "type") {
            parseFilter(IllustQueryFilter::class, emptyMap())
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'number' type cast error: Expected number type of Int.", "number") {
            parseFilter(ScalarFilter::class, mapOf("number" to listOf("")))
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'type' type cast error: Cannot convert '[image]' to enum type TagAddressType.", "type") {
            parseFilter(ScalarFilter::class, mapOf("type" to listOf("image")))
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'order' must be one of [id, name].", "order") {
            parseFilter(OrderFilter::class, mapOf("order" to listOf("score")))
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'tags' type cast error: Expected number type of Int.", "tags") {
            parseFilter(ListFilter::class, mapOf("tags" to listOf("1,x")))
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'tagme' type cast error: Cannot convert 'TAG,AUTHOR' to composition type Tagme.", "tagme") {
            parseFilter(CompositionFilter::class, mapOf("tagme" to listOf("TAG,AUTHOR")))
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'date' type cast error: Text '2020/01/02' could not be parsed at index 4", "date") {
            parseFilter(ScalarFilter::class, mapOf("date" to listOf("2020/01/02")))
        }
    }

    @Test
    fun parseRepeatedlyUsesStableResult() {
        val params = mapOf("type" to listOf("IMAGE"), "limit" to listOf("20"))
        repeat(3) {
            val filter = parseFilter(IllustQueryFilter::class, params)
            assertEquals(20, filter.limit)
            assertEquals(IllustQueryType.IMAGE, filter.type)
        }
    }

    private fun assertBusiness(code: String, message: String, info: Any?, block: () -> Unit) {
        val error = assertFailsWith<BusinessException>(block = block)
        assertEquals(code, error.exception.code)
        assertEquals(message, error.message)
        assertEquals(info, error.exception.info)
    }
}
