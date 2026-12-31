package com.heerkirov.hedge.server.library.form

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.node.JsonNodeType
import com.heerkirov.hedge.server.utils.Json.parseJSONObject
import com.heerkirov.hedge.server.utils.composition.Composition
import com.heerkirov.hedge.server.utils.types.Opt
import java.time.Instant
import java.time.LocalDate
import java.util.concurrent.ConcurrentHashMap
import kotlin.reflect.KClass
import kotlin.reflect.KFunction
import kotlin.reflect.KParameter
import kotlin.reflect.KType
import kotlin.reflect.full.isSubclassOf
import kotlin.reflect.full.primaryConstructor

/**
 * 已编译的表单结构。类型解析只在首次遇到该类型时执行，之后直接复用。
 */
internal class FormSchema<T : Any>(val formClass: KClass<T>) {
    val constructor: KFunction<T> = formClass.primaryConstructor!!
    lateinit var fields: Array<FormField>
        private set

    fun compile() {
        fields = Array(constructor.parameters.size) { index ->
            val parameter = constructor.parameters[index]
            FormField(
                parameter = parameter,
                name = parameter.name!!,
                optional = parameter.isOptional,
                missingAsUndefined = !parameter.isOptional && parameter.type.classifier == Opt::class,
                validator = compileValidator(parameter.annotations)
            )
        }
    }
}

internal class FormField(
    val parameter: KParameter,
    val name: String,
    val optional: Boolean,
    val missingAsUndefined: Boolean,
    val validator: FieldValidator?
) {
    //类型计划延后到字段真正被读取时再编译，保持与逐字段解析相同的失败时机。
    val plan: JsonPlan by lazy { jsonPlanOf(parameter.type) }
}

/**
 * 将JsonNode读成目标类型的编译结果。
 */
internal fun interface JsonPlan {
    fun read(node: JsonNode): Any?
}

private val formSchemas = ConcurrentHashMap<Class<*>, FormSchema<*>>()
private val formSchemaLock = Any()

@Suppress("UNCHECKED_CAST")
internal fun <T : Any> formSchemaOf(formClass: KClass<T>): FormSchema<T> {
    formSchemas[formClass.java]?.let { return it as FormSchema<T> }
    synchronized(formSchemaLock) {
        formSchemas[formClass.java]?.let { return it as FormSchema<T> }
        val schema = FormSchema(formClass)
        //先放入缓存，再编译字段，以便递归类型能拿到自身schema。
        formSchemas[formClass.java] = schema
        try {
            schema.compile()
        }catch (e: Throwable) {
            formSchemas.remove(formClass.java, schema)
            throw e
        }
        return schema
    }
}

internal fun jsonPlanOf(kType: KType): JsonPlan {
    val kClass = resolveKClass(kType)
    if(kClass == Opt::class) {
        val inner = jsonPlanOf(kType.arguments.first().type!!)
        return JsonPlan { node -> Opt(inner.read(node)) }
    }

    val nonNullPlan = compileNonNullJsonPlan(kClass, kType)
    return if(kType.isMarkedNullable) {
        JsonPlan { node -> if(node.isNull) null else nonNullPlan.read(node) }
    }else{
        JsonPlan { node ->
            if(node.isNull) throw NullPointerException()
            nonNullPlan.read(node)
        }
    }
}

private fun compileNonNullJsonPlan(kClass: KClass<*>, kType: KType): JsonPlan {
    return when {
        kClass == List::class || kClass == Set::class -> {
            val subPlan = jsonPlanOf(kType.arguments.first().type!!)
            JsonPlan { node ->
                if(node.nodeType != JsonNodeType.ARRAY) throw ClassCastException("Excepted type is ${JsonNodeType.ARRAY} but actual type is ${node.nodeType}.")
                try {
                    node.map { subPlan.read(it) }
                }catch (e: NullPointerException) {
                    throw ClassCastException("Element of array cannot be null.")
                }
            }
        }
        kClass == Map::class -> {
            val keyPlan = mapKeyPlanOf(kType.arguments[0].type!!)
            val valuePlan = jsonPlanOf(kType.arguments[1].type!!)
            JsonPlan { node ->
                if(node.nodeType != JsonNodeType.OBJECT) throw ClassCastException("Excepted type is ${JsonNodeType.OBJECT} but actual type is ${node.nodeType}.")
                try {
                    node.properties().associate { entry -> Pair(keyPlan.read(entry.key), valuePlan.read(entry.value)) }
                }catch (e: NullPointerException) {
                    throw ClassCastException("Value of object cannot be null.")
                }
            }
        }
        kClass == String::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.STRING) throw ClassCastException("Excepted type is ${JsonNodeType.STRING} but actual type is ${node.nodeType}.")
            node.asText()
        }
        kClass == Boolean::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.BOOLEAN) throw ClassCastException("Excepted type is ${JsonNodeType.BOOLEAN} but actual type is ${node.nodeType}.")
            node.asBoolean()
        }
        kClass == Int::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.NUMBER) throw ClassCastException("Excepted type is ${JsonNodeType.NUMBER} but actual type is ${node.nodeType}.")
            if(!node.isInt && !node.isLong) throw ClassCastException("Excepted number type of Int.")
            node.asInt()
        }
        kClass == Long::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.NUMBER) throw ClassCastException("Excepted type is ${JsonNodeType.NUMBER} but actual type is ${node.nodeType}.")
            if(!node.isInt && !node.isLong) throw ClassCastException("Excepted number type of Long.")
            node.asLong()
        }
        kClass == Double::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.NUMBER) throw ClassCastException("Excepted type is ${JsonNodeType.NUMBER} but actual type is ${node.nodeType}.")
            node.asDouble()
        }
        kClass == Float::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.NUMBER) throw ClassCastException("Excepted type is ${JsonNodeType.NUMBER} but actual type is ${node.nodeType}.")
            node.asDouble().toFloat()
        }
        kClass == Instant::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.STRING) throw ClassCastException("Excepted type is ${JsonNodeType.STRING} but actual type is ${node.nodeType}.")
            parseInstant(node.asText())
        }
        kClass == LocalDate::class -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.STRING) throw ClassCastException("Excepted type is ${JsonNodeType.STRING} but actual type is ${node.nodeType}.")
            parseLocalDate(node.asText())
        }
        kClass == Any::class -> JsonPlan { node -> mapAnyWithoutType(node) }
        kClass.isData -> {
            @Suppress("UNCHECKED_CAST")
            val nestedClass = kClass as KClass<Any>
            JsonPlan { node ->
                if(node.nodeType != JsonNodeType.OBJECT) throw ClassCastException("Excepted type is ${JsonNodeType.OBJECT} but actual type is ${node.nodeType}.")
                mapForm(node, nestedClass)
            }
        }
        kClass.isSubclassOf(Enum::class) -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.STRING) throw ClassCastException("Excepted type is ${JsonNodeType.STRING} but actual type is ${node.nodeType}.")
            parseEnumValue(kClass, node.asText())
        }
        kClass.isSubclassOf(Composition::class) -> JsonPlan { node ->
            if(node.nodeType != JsonNodeType.ARRAY) throw ClassCastException("Excepted type is ${JsonNodeType.ARRAY} but actual type is ${node.nodeType}.")
            parseComposition(kClass, node.parseJSONObject<List<String>>())
        }
        else -> JsonPlan { node ->
            try {
                node.parseJSONObject(kClass.java)
            }catch (e: Exception) {
                throw ClassCastException("Cannot convert object to ${kClass.simpleName}: ${e.message}")
            }
        }
    }
}

private fun interface MapKeyPlan {
    fun read(key: String): Any?
}

private fun mapKeyPlanOf(kType: KType): MapKeyPlan {
    val kClass = resolveKClass(kType)
    return when {
        kClass == String::class -> MapKeyPlan { key -> key }
        kClass == Int::class -> MapKeyPlan { key -> key.toIntOrNull() ?: throw ClassCastException("Expected number type of Int.") }
        kClass == Long::class -> MapKeyPlan { key -> key.toLongOrNull() ?: throw ClassCastException("Expected number type of Long.") }
        kClass == Float::class -> MapKeyPlan { key -> key.toFloatOrNull() ?: throw ClassCastException("Expected number type of Float.") }
        kClass == Double::class -> MapKeyPlan { key -> key.toDoubleOrNull() ?: throw ClassCastException("Expected number type of Double.") }
        kClass == Boolean::class -> MapKeyPlan { key -> key.toBoolean() }
        kClass == Instant::class -> MapKeyPlan { key -> parseInstant(key) }
        kClass == LocalDate::class -> MapKeyPlan { key -> parseLocalDate(key) }
        kClass.isSubclassOf(Enum::class) -> MapKeyPlan { key -> parseEnumValue(kClass, key) }
        else -> MapKeyPlan { throw IllegalArgumentException("Cannot analyse argument of type '$kClass'.") }
    }
}

/**
 * 在未知类型时，按JSON节点自身形态转换。
 */
internal fun mapAnyWithoutType(jsonNode: JsonNode): Any {
    return when(jsonNode.nodeType) {
        JsonNodeType.NUMBER -> if(jsonNode.isInt || jsonNode.isLong) {
            jsonNode.asInt()
        }else{
            jsonNode.asDouble()
        }
        JsonNodeType.STRING -> jsonNode.asText()
        JsonNodeType.BOOLEAN -> jsonNode.asBoolean()
        JsonNodeType.ARRAY -> jsonNode.parseJSONObject()
        JsonNodeType.OBJECT -> jsonNode.parseJSONObject()
        else -> throw ClassCastException("Cannot parse type ${jsonNode.nodeType}.")
    }
}
