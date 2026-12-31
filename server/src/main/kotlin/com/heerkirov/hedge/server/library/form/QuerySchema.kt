package com.heerkirov.hedge.server.library.form

import com.heerkirov.hedge.server.exceptions.ParamRequired
import com.heerkirov.hedge.server.exceptions.ParamTypeError
import com.heerkirov.hedge.server.exceptions.be
import com.heerkirov.hedge.server.utils.composition.Composition
import com.heerkirov.hedge.server.utils.types.OrderItem
import java.lang.Exception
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
 * 已编译的查询过滤器结构。
 */
internal class QuerySchema<T : Any>(val filterClass: KClass<T>) {
    val constructor: KFunction<T> = filterClass.primaryConstructor!!
    lateinit var fields: Array<QueryField>
        private set

    fun compile() {
        fields = Array(constructor.parameters.size) { index ->
            val parameter = constructor.parameters[index]
            QueryField(parameter, compileQueryFieldKind(parameter))
        }
    }
}

internal class QueryField(
    val parameter: KParameter,
    val kind: QueryFieldKind
) {
    val name: String = parameter.name!!
}

internal sealed class QueryFieldKind {
    class Limit(val default: Int) : QueryFieldKind()
    class Offset(val default: Int) : QueryFieldKind()
    data object Search : QueryFieldKind()
    class Order(val options: Map<String, String>?) : QueryFieldKind()
    class General(val multi: Boolean, private val type: KType) : QueryFieldKind() {
        val plan: QueryPlan by lazy { queryPlanOf(type) }
    }
}

internal fun interface QueryPlan {
    fun read(values: List<String>): Any
}

private val querySchemas = ConcurrentHashMap<Class<*>, QuerySchema<*>>()
private val querySchemaLock = Any()

@Suppress("UNCHECKED_CAST")
internal fun <T : Any> querySchemaOf(filterClass: KClass<T>): QuerySchema<T> {
    querySchemas[filterClass.java]?.let { return it as QuerySchema<T> }
    synchronized(querySchemaLock) {
        querySchemas[filterClass.java]?.let { return it as QuerySchema<T> }
        val schema = QuerySchema(filterClass)
        querySchemas[filterClass.java] = schema
        try {
            schema.compile()
        }catch (e: Throwable) {
            querySchemas.remove(filterClass.java, schema)
            throw e
        }
        return schema
    }
}

private fun compileQueryFieldKind(parameter: KParameter): QueryFieldKind {
    return when(val special = parameter.annotations.firstOrNull { it is Limit || it is Offset || it is Search || it is Order }) {
        null -> {
            val multi = parameter.type.classifier == List::class || parameter.type.classifier == Set::class
            QueryFieldKind.General(multi, parameter.type)
        }
        is Limit -> QueryFieldKind.Limit(special.default)
        is Offset -> QueryFieldKind.Offset(special.default)
        is Search -> QueryFieldKind.Search
        is Order -> QueryFieldKind.Order(special.options.takeIf { it.isNotEmpty() }?.associate { Pair(it.lowercase(), it) })
        else -> throw UnsupportedOperationException()
    }
}

internal fun queryPlanOf(kType: KType): QueryPlan {
    val kClass = kType.classifier as KClass<*>
    return when {
        kClass == String::class -> QueryPlan { values -> values.first() }
        kClass == Int::class -> QueryPlan { values -> values.first().toIntOrNull() ?: throw ClassCastException("Expected number type of Int.") }
        kClass == Long::class -> QueryPlan { values -> values.first().toLongOrNull() ?: throw ClassCastException("Expected number type of Long.") }
        kClass == Float::class -> QueryPlan { values -> values.first().toFloatOrNull() ?: throw ClassCastException("Expected number type of Float.") }
        kClass == Double::class -> QueryPlan { values -> values.first().toDoubleOrNull() ?: throw ClassCastException("Expected number type of Double.") }
        kClass == Boolean::class -> QueryPlan { values -> values.first().toBoolean() }
        kClass == Instant::class -> QueryPlan { values -> parseInstant(values.first()) }
        kClass == LocalDate::class -> QueryPlan { values -> parseLocalDate(values.first()) }
        kClass == List::class || kClass == Set::class -> {
            val subPlan = queryPlanOf(kType.arguments.first().type!!)
            QueryPlan { values ->
                try {
                    values.map { item ->
                        subPlan.read(splitQueryList(item))
                    }
                }catch (e: NullPointerException) {
                    throw ClassCastException("Element of array cannot be null.")
                }
            }
        }
        kClass.isSubclassOf(Enum::class) -> QueryPlan { values ->
            parseEnumValue(kClass, values.first(), values.toString())
        }
        kClass.isSubclassOf(Composition::class) -> QueryPlan { values -> parseComposition(kClass, values) }
        else -> QueryPlan { throw IllegalArgumentException("Cannot analyse argument of type '$kClass'.") }
    }
}

internal fun splitQueryList(parameterValue: String, delimiter: Char = ','): List<String> {
    return try {
        parameterValue.split(delimiter).asSequence().filter { it.isNotBlank() }.map { it.trim() }.toList()
    }catch (e: Exception) {
        throw ClassCastException("Cannot convert '$parameterValue' to arraylist like 'A, B, C'.")
    }
}

internal fun parseOrderValues(field: QueryField, annotationOptions: Map<String, String>?, parameterValue: List<String>?): Pair<KParameter, List<OrderItem>>? {
    val parameter = field.parameter
    return when {
        !parameterValue.isNullOrEmpty() -> {
            val arraylist = parameterValue.map(::OrderItem).let { items ->
                if(annotationOptions == null) items else items.map {
                    val match = annotationOptions[it.name.lowercase()] ?: throw be(ParamTypeError(parameter.name!!, "must be one of [${annotationOptions.values.joinToString(", ")}]."))
                    OrderItem(match, it.desc)
                }
            }
            Pair(parameter, arraylist)
        }
        parameter.isOptional -> null
        else -> throw be(ParamRequired(parameter.name!!))
    }
}
