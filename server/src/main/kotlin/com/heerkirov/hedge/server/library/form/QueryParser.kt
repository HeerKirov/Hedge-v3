package com.heerkirov.hedge.server.library.form

import com.heerkirov.hedge.server.exceptions.ParamRequired
import com.heerkirov.hedge.server.exceptions.ParamTypeError
import com.heerkirov.hedge.server.exceptions.be
import io.javalin.http.Context
import kotlin.reflect.KClass
import kotlin.reflect.KParameter


inline fun <reified T : Any> Context.queryAsFilter(): T {
    return parseFilter(T::class, this.queryParamMap())
}

fun <T : Any> parseFilter(kClass: KClass<T>, parameterMap: Map<String, List<String>>): T {
    val schema = querySchemaOf(kClass)
    val args = HashMap<KParameter, Any?>(schema.fields.size)

    for(field in schema.fields) {
        val parsed = when(val kind = field.kind) {
            is QueryFieldKind.Limit -> {
                val parameterValue = takeParameterValue(parameterMap, field.name, false)
                Pair(field.parameter, parameterValue?.firstOrNull()?.toIntOrNull() ?: kind.default)
            }
            is QueryFieldKind.Offset -> {
                val parameterValue = takeParameterValue(parameterMap, field.name, false)
                Pair(field.parameter, parameterValue?.firstOrNull()?.toIntOrNull() ?: kind.default)
            }
            is QueryFieldKind.Search -> {
                val parameterValue = takeParameterValue(parameterMap, field.name, false)
                Pair(field.parameter, parameterValue?.firstOrNull())
            }
            is QueryFieldKind.Order -> {
                val parameterValue = takeParameterValue(parameterMap, field.name, true)
                parseOrderValues(field, kind.options, parameterValue)
            }
            is QueryFieldKind.General -> {
                val parameterValue = takeParameterValue(parameterMap, field.name, kind.multi)
                parseGeneralParameter(field, kind.plan, parameterValue)
            }
        }
        if(parsed != null) {
            args[parsed.first] = parsed.second
        }
    }

    return schema.constructor.callBy(args)
}

private fun takeParameterValue(parameterMap: Map<String, List<String>>, key: String, multi: Boolean, delimiter: Char = ','): List<String>? {
    return if(multi) {
        val p = parameterMap[key]?.flatMap { p -> p.split(delimiter) } ?: emptyList()
        val pList = parameterMap["$key[]"] ?: emptyList()
        (p + pList).filter { it.isNotBlank() }.map { it.trim() }.takeIf { it.isNotEmpty() }
    }else{
        parameterMap[key]
    }
}

private fun parseGeneralParameter(field: QueryField, plan: QueryPlan, parameterValue: List<String>?): Pair<KParameter, Any?>? {
    return when {
        !parameterValue.isNullOrEmpty() -> {
            val value = try {
                plan.read(parameterValue)
            }catch (e: ClassCastException) {
                throw be(ParamTypeError(field.name, e.message?.let { "type cast error: $it" } ?: "type cast failed."))
            }
            Pair(field.parameter, value)
        }
        field.parameter.isOptional -> null
        else -> throw be(ParamRequired(field.name))
    }
}
