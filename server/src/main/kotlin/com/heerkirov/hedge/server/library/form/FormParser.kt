package com.heerkirov.hedge.server.library.form

import com.fasterxml.jackson.databind.JsonNode
import com.heerkirov.hedge.server.exceptions.ParamRequired
import com.heerkirov.hedge.server.exceptions.ParamTypeError
import com.heerkirov.hedge.server.exceptions.be
import com.heerkirov.hedge.server.utils.Json.parseJsonNode
import com.heerkirov.hedge.server.utils.types.undefined
import io.javalin.http.Context
import kotlin.reflect.KClass
import kotlin.reflect.KParameter

/**
 * 使用自定义的表单解析器来解析表单。
 * 相比于直接使用jackson解析：
 * - 提供了更完备、更符合业务的错误信息反馈。
 * - 提供了更符合需要的注解校验器。
 * - 提供了供给partial update所需的opt选项的解析。
 */
inline fun <reified T : Any> Context.bodyAsForm(): T {
    return mapForm(this.body().parseJsonNode(), T::class)
}

inline fun <reified T : Any> Context.bodyAsListForm(): List<T> {
    return mapListForm(this.body().parseJsonNode(), T::class)
}

/**
 * 将JSON数组转换为表单对象列表。
 */
fun <T : Any> mapListForm(jsonNode: JsonNode, formClass: KClass<T>): List<T> {
    if(jsonNode.isArray) {
        return jsonNode.map { mapForm(it, formClass) }
    }else{
        throw be(ParamTypeError("body", "Request body must be List."))
    }
}

/**
 * 执行将jsonNode转换为Form定义的Object的过程。
 */
fun <T : Any> mapForm(jsonNode: JsonNode, formClass: KClass<T>): T {
    val schema = formSchemaOf(formClass)
    val args = HashMap<KParameter, Any?>(schema.fields.size)

    for(field in schema.fields) {
        when {
            //form中包含对此field的定义，将其提取出来
            jsonNode.has(field.name) -> {
                val node = jsonNode.get(field.name)
                val value = try {
                    field.plan.read(node)
                }catch (e: ClassCastException) {
                    throw be(ParamTypeError(field.name, e.message?.let { "type cast error: $it" } ?: "type cast failed."))
                }catch (e: NullPointerException) {
                    throw be(ParamTypeError(field.name, "cannot be null."))
                }

                validateParsedValue(field.validator, field.name, value)
                args[field.parameter] = value
            }
            //form中不包含field的定义，但是参数定义表示此field可选
            field.optional -> {}
            //不包含定义且必选
            field.missingAsUndefined -> {
                //Opt类型会自动解析为undefined值
                args[field.parameter] = undefined<Any?>()
            }
            else -> throw be(ParamRequired(field.name))
        }
    }

    return schema.constructor.callBy(args)
}
