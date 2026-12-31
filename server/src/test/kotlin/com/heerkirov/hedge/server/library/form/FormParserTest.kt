package com.heerkirov.hedge.server.library.form

import com.fasterxml.jackson.databind.JsonNode
import com.heerkirov.hedge.server.dto.form.FindSimilarResultResolveForm
import com.heerkirov.hedge.server.dto.form.FindSimilarTaskCreateForm
import com.heerkirov.hedge.server.dto.form.IllustUpdateForm
import com.heerkirov.hedge.server.dto.form.TagBulkForm
import com.heerkirov.hedge.server.dto.form.TagCreateForm
import com.heerkirov.hedge.server.dto.form.TagUpdateForm
import com.heerkirov.hedge.server.enums.TagAddressType
import com.heerkirov.hedge.server.enums.TagTopicType
import com.heerkirov.hedge.server.exceptions.BusinessException
import com.heerkirov.hedge.server.model.FindSimilarTask
import com.heerkirov.hedge.server.model.Illust
import com.heerkirov.hedge.server.utils.Json.parseJsonNode
import com.heerkirov.hedge.server.utils.types.Opt
import java.time.Instant
import java.time.LocalDate
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue

class FormParserTest {
    data class ScalarForm(
        val text: String,
        val number: Int,
        val longNumber: Long,
        val flag: Boolean,
        val ratio: Double,
        val weight: Float,
        val instant: Instant,
        val date: LocalDate,
        val type: TagAddressType
    )

    data class Nested(val id: Int, val name: String? = null)

    data class NestedForm(
        val nested: Nested,
        val items: List<Int>,
        val objects: List<Nested>,
        val mapping: Map<String, Int>,
        val typedKeys: Map<TagAddressType, String>,
        val intKeys: Map<Int, Nested>
    )

    data class OptionalForm(
        val required: String,
        val optional: String = "default",
        val nullable: String?,
        val optText: Opt<String>,
        val optNullable: Opt<String?>
    )

    data class ValidateForm(
        @NotBlank @Length(4) val name: String,
        @Min(0) val ordinal: Int? = null,
        @Range(1, 3) val ranged: Int? = null,
        @ExcludeEnum(["NODE"]) val topicType: TagTopicType? = null,
        @NotBlank val optName: Opt<String> = Opt("keep")
    )

    data class CompositionForm(val tagme: Illust.Tagme)

    data class AnyForm(val extra: Any?)

    data class JsonForm(val node: JsonNode)

    data class ListNullableForm(val items: List<Int?>)

    data class SetForm(val items: Set<Int>)

    class NonDataForm(val id: Int, val opt: Opt<String>)

    @Test
    fun parseScalarFields() {
        val form = mapForm(
            """
            {
              "text":"hello",
              "number":7,
              "longNumber":9999999999,
              "flag":true,
              "ratio":1,
              "weight":2,
              "instant":"2020-01-02T03:04:05Z",
              "date":"2020-01-02",
              "type":"tag"
            }
            """.parseJsonNode(),
            ScalarForm::class
        )

        assertEquals("hello", form.text)
        assertEquals(7, form.number)
        assertEquals(9999999999L, form.longNumber)
        assertEquals(true, form.flag)
        assertEquals(1.0, form.ratio)
        assertEquals(2.0f, form.weight)
        assertEquals(Instant.parse("2020-01-02T03:04:05Z"), form.instant)
        assertEquals(LocalDate.parse("2020-01-02"), form.date)
        assertEquals(TagAddressType.TAG, form.type)
    }

    @Test
    fun parseNestedCollectionsAndMaps() {
        val form = mapForm(
            """
            {
              "nested":{"id":1},
              "items":[1,2],
              "objects":[{"id":3,"name":"n"}],
              "mapping":{"a":1},
              "typedKeys":{"addr":"x"},
              "intKeys":{"9":{"id":4}}
            }
            """.parseJsonNode(),
            NestedForm::class
        )

        assertEquals(Nested(1, null), form.nested)
        assertEquals(listOf(1, 2), form.items)
        assertEquals(listOf(Nested(3, "n")), form.objects)
        assertEquals(mapOf("a" to 1), form.mapping)
        assertEquals(mapOf(TagAddressType.ADDR to "x"), form.typedKeys)
        assertEquals(mapOf(9 to Nested(4, null)), form.intKeys)
    }

    @Test
    fun parseOptionalNullableAndOptFields() {
        val missing = mapForm(
            """{"required":"r","nullable":null}""".parseJsonNode(),
            OptionalForm::class
        )
        assertEquals("r", missing.required)
        assertEquals("default", missing.optional)
        assertNull(missing.nullable)
        assertTrue(missing.optText.isUndefined)
        assertTrue(missing.optNullable.isUndefined)

        val present = mapForm(
            """{"required":"r","nullable":"n","optional":"o","optText":"t","optNullable":null}""".parseJsonNode(),
            OptionalForm::class
        )
        assertEquals("o", present.optional)
        assertEquals("n", present.nullable)
        assertEquals(Opt("t"), present.optText)
        assertEquals(Opt<String?>(null), present.optNullable)
    }

    @Test
    fun parseCompositionAnyJsonNodeAndUnknownFields() {
        val composition = mapForm("""{"tagme":["tag","SOURCE"]}""".parseJsonNode(), CompositionForm::class)
        assertEquals(Illust.Tagme.TAG + Illust.Tagme.SOURCE, composition.tagme)

        val empty = mapForm("""{"tagme":[]}""".parseJsonNode(), CompositionForm::class)
        assertEquals(Illust.Tagme.EMPTY, empty.tagme)

        val anyObject = mapForm("""{"extra":{"x":1,"y":[true]}}""".parseJsonNode(), AnyForm::class)
        assertEquals(mapOf("x" to 1, "y" to listOf(true)), anyObject.extra)

        val anyNull = mapForm("""{"extra":null}""".parseJsonNode(), AnyForm::class)
        assertNull(anyNull.extra)

        val anyBig = mapForm("""{"extra":9999999999}""".parseJsonNode(), AnyForm::class)
        assertEquals(1410065407, anyBig.extra)

        val json = mapForm("""{"node":{"k":1}}""".parseJsonNode(), JsonForm::class)
        assertEquals(1, json.node.get("k").asInt())

        val nested = mapForm("""{"id":1,"zzz":2}""".parseJsonNode(), Nested::class)
        assertEquals(Nested(1, null), nested)
    }

    @Test
    fun parseNonDataClassAndListForm() {
        val form = mapForm("""{"id":1}""".parseJsonNode(), NonDataForm::class)
        assertEquals(1, form.id)
        assertTrue(form.opt.isUndefined)

        val list = mapListForm(
            """[{"id":1},{"id":2,"name":"b"}]""".parseJsonNode(),
            Nested::class
        )
        assertEquals(listOf(Nested(1, null), Nested(2, "b")), list)

        assertBusiness("PARAM_TYPE_ERROR", "Param 'body' Request body must be List.", "body") {
            mapListForm("""{"id":1}""".parseJsonNode(), Nested::class)
        }
    }

    @Test
    fun parseRealForms() {
        val created = mapForm(
            """{"name":"n","parentId":null,"type":"TAG"}""".parseJsonNode(),
            TagCreateForm::class
        )
        assertEquals("n", created.name)
        assertEquals(TagAddressType.TAG, created.type)
        assertEquals("", created.description)
        assertEquals(false, created.dryRun)

        val updated = mapForm(
            """{"description":null,"score":3}""".parseJsonNode(),
            IllustUpdateForm::class
        )
        assertEquals(Opt<String?>(null), updated.description)
        assertEquals(Opt<Int?>(3), updated.score)
        assertTrue(updated.tags.isUndefined)
        assertTrue(updated.favorite.isUndefined)

        val bulk = mapForm(
            """{"name":"n","children":[{"name":"c"}]}""".parseJsonNode(),
            TagBulkForm::class
        )
        assertEquals("n", bulk.name)
        assertTrue(bulk.rename.isUndefined)
        assertEquals("c", bulk.children!!.single().name)

        val task = mapForm(
            """{"selector":{"type":"image","imageIds":[1,2]}}""".parseJsonNode(),
            FindSimilarTaskCreateForm::class
        )
        assertEquals(FindSimilarTask.TaskSelectorOfImages(listOf(1, 2)), task.selector)
        assertNull(task.config)

        val resolve = mapForm(
            """{"actions":[{"type":"DELETE","imageIds":[1],"deleteCompletely":true}],"clear":false}""".parseJsonNode(),
            FindSimilarResultResolveForm::class
        )
        val action = assertIs<FindSimilarResultResolveForm.DeleteResolution>(resolve.actions.single())
        assertEquals(listOf(1), action.imageIds)
        assertEquals(true, action.deleteCompletely)
        assertEquals(false, resolve.clear)
    }

    @Test
    fun rejectMissingRequiredAndNull() {
        assertBusiness("PARAM_REQUIRED", "Param 'number' is required.", "number") {
            mapForm(
                """{"text":"a","longNumber":2,"flag":true,"ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05Z","date":"2020-01-02","type":"TAG"}""".parseJsonNode(),
                ScalarForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'text' cannot be null.", "text") {
            mapForm(
                """{"text":null,"number":1,"longNumber":2,"flag":true,"ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05Z","date":"2020-01-02","type":"TAG"}""".parseJsonNode(),
                ScalarForm::class
            )
        }
        assertBusiness("PARAM_REQUIRED", "Param 'nullable' is required.", "nullable") {
            mapForm("""{"required":"r"}""".parseJsonNode(), OptionalForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'optText' cannot be null.", "optText") {
            mapForm("""{"required":"r","nullable":null,"optText":null}""".parseJsonNode(), OptionalForm::class)
        }
        assertBusiness("PARAM_REQUIRED", "Param 'id' is required.", "id") {
            mapForm("""[]""".parseJsonNode(), Nested::class)
        }
        assertBusiness("PARAM_REQUIRED", "Param 'id' is required.", "id") {
            mapForm("""{"objects":[{}],"nested":{"id":1},"items":[],"mapping":{},"typedKeys":{},"intKeys":{}}""".parseJsonNode(), NestedForm::class)
        }
    }

    @Test
    fun rejectTypeErrors() {
        val prefix = """{"text":"a","longNumber":2,"flag":true,"ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05Z","date":"2020-01-02","type":"TAG""""
        assertBusiness("PARAM_TYPE_ERROR", "Param 'number' type cast error: Excepted number type of Int.", "number") {
            mapForm("""$prefix,"number":1.5}""".parseJsonNode(), ScalarForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'number' type cast error: Excepted type is NUMBER but actual type is STRING.", "number") {
            mapForm("""$prefix,"number":"1"}""".parseJsonNode(), ScalarForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'flag' type cast error: Excepted type is BOOLEAN but actual type is STRING.", "flag") {
            mapForm(
                """{"text":"a","number":1,"longNumber":2,"flag":"true","ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05Z","date":"2020-01-02","type":"TAG"}""".parseJsonNode(),
                ScalarForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'instant' type cast error: Text '2020-01-02T03:04:05' could not be parsed at index 19", "instant") {
            mapForm(
                """{"text":"a","number":1,"longNumber":2,"flag":true,"ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05","date":"2020-01-02","type":"TAG"}""".parseJsonNode(),
                ScalarForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'date' type cast error: Text '2020/01/02' could not be parsed at index 4", "date") {
            mapForm(
                """{"text":"a","number":1,"longNumber":2,"flag":true,"ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05Z","date":"2020/01/02","type":"TAG"}""".parseJsonNode(),
                ScalarForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'type' type cast error: Cannot convert 'NOPE' to enum type TagAddressType.", "type") {
            mapForm(
                """{"text":"a","number":1,"longNumber":2,"flag":true,"ratio":1.5,"weight":1.0,"instant":"2020-01-02T03:04:05Z","date":"2020-01-02","type":"NOPE"}""".parseJsonNode(),
                ScalarForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'items' type cast error: Element of array cannot be null.", "items") {
            mapForm(
                """{"nested":{"id":1},"items":[1,null],"objects":[],"mapping":{},"typedKeys":{},"intKeys":{}}""".parseJsonNode(),
                NestedForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'intKeys' type cast error: Value of object cannot be null.", "intKeys") {
            mapForm(
                """{"nested":{"id":1},"items":[],"objects":[],"mapping":{},"typedKeys":{},"intKeys":{"1":null}}""".parseJsonNode(),
                NestedForm::class
            )
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'tagme' type cast error: Cannot convert 'NOPE' to composition type Tagme.", "tagme") {
            mapForm("""{"tagme":["NOPE"]}""".parseJsonNode(), CompositionForm::class)
        }
        assertBusiness(
            "PARAM_TYPE_ERROR",
            "Param 'tagme' type cast error: class java.lang.Integer cannot be cast to class java.lang.String (java.lang.Integer and java.lang.String are in module java.base of loader 'bootstrap')",
            "tagme"
        ) {
            mapForm("""{"tagme":[1]}""".parseJsonNode(), CompositionForm::class)
        }

        val nullableItems = mapForm("""{"items":[1,null]}""".parseJsonNode(), ListNullableForm::class)
        assertEquals(listOf(1, null), nullableItems.items)

        assertFailsWith<IllegalArgumentException> {
            mapForm("""{"items":[1,2]}""".parseJsonNode(), SetForm::class)
        }
    }

    @Test
    fun rejectValidationErrors() {
        assertBusiness("PARAM_TYPE_ERROR", "Param 'name' cannot be blank.", "name") {
            mapForm("""{"name":"  "}""".parseJsonNode(), ValidateForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'name' cannot longer than 5.", "name") {
            mapForm("""{"name":"abcde"}""".parseJsonNode(), ValidateForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'ordinal' must be greater than 0.", "ordinal") {
            mapForm("""{"name":"abcd","ordinal":-1}""".parseJsonNode(), ValidateForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'ranged' must be in range [1, 3].", "ranged") {
            mapForm("""{"name":"abcd","ranged":4}""".parseJsonNode(), ValidateForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'topicType' cannot be excluded value 'NODE'.", "topicType") {
            mapForm("""{"name":"abcd","topicType":"node"}""".parseJsonNode(), ValidateForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'optName' cannot be blank.", "optName") {
            mapForm("""{"name":"abcd","optName":" "}""".parseJsonNode(), ValidateForm::class)
        }
        assertBusiness("PARAM_TYPE_ERROR", "Param 'name' cannot be blank.", "name") {
            mapForm("""{"name":" "}""".parseJsonNode(), TagUpdateForm::class)
        }

        val ok = mapForm("""{"name":"abcd","ordinal":0,"ranged":1,"topicType":"ip"}""".parseJsonNode(), ValidateForm::class)
        assertEquals("abcd", ok.name)
        assertEquals(0, ok.ordinal)
        assertEquals(1, ok.ranged)
        assertEquals(TagTopicType.IP, ok.topicType)
        assertEquals(Opt("keep"), ok.optName)
    }

    @Test
    fun parseRepeatedlyUsesStableResult() {
        val json = """{"id":8,"name":"x"}""".parseJsonNode()
        repeat(3) {
            assertEquals(Nested(8, "x"), mapForm(json, Nested::class))
        }
    }

    private fun assertBusiness(code: String, message: String, info: Any?, block: () -> Unit) {
        val error = assertFailsWith<BusinessException>(block = block)
        assertEquals(code, error.exception.code)
        assertEquals(message, error.message)
        assertEquals(info, error.exception.info)
    }
}
