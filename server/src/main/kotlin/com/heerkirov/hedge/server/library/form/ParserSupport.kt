package com.heerkirov.hedge.server.library.form

import com.heerkirov.hedge.server.exceptions.ParamTypeError
import com.heerkirov.hedge.server.exceptions.be
import com.heerkirov.hedge.server.utils.DateTime.parseDate
import com.heerkirov.hedge.server.utils.composition.Composition
import com.heerkirov.hedge.server.utils.composition.CompositionGenerator
import com.heerkirov.hedge.server.utils.types.Opt
import java.time.Instant
import java.time.LocalDate
import java.time.format.DateTimeParseException
import java.util.concurrent.ConcurrentHashMap
import kotlin.reflect.KClass
import kotlin.reflect.KType
import kotlin.reflect.KTypeParameter

/**
 * 解析KType对应的KClass。无法识别时抛出类型转换错误。
 */
internal fun resolveKClass(kType: KType): KClass<*> {
    return when (val classifier = kType.classifier) {
        is KClass<*> -> classifier
        is KTypeParameter -> classifier.variance.declaringJavaClass.kotlin
        else -> throw ClassCastException("kType is ${kType.classifier}.")
    }
}

/**
 * 将字符串按枚举名解析。名称大小写不敏感。
 */
internal fun parseEnumValue(kClass: KClass<*>, value: String, errorValue: String = value): Any {
    val enumClass = kClass.java
    val matched = enumConstantsOf(enumClass)[value.uppercase()]
    return matched ?: throw ClassCastException("Cannot convert '$errorValue' to enum type ${kClass.simpleName}.")
}

/**
 * 将字符串列表合并为组合值。
 */
internal fun parseComposition(kClass: KClass<*>, values: List<String>): Any {
    @Suppress("UNCHECKED_CAST")
    val generator = CompositionGenerator.getGenericGenerator(kClass as KClass<out Composition<*>>)
    var base = 0
    for (value in values) {
        val element = generator.parse(value) ?: throw ClassCastException("Cannot convert '$value' to composition type ${kClass.simpleName}.")
        base = base or element.value
    }
    return generator.newInstance(base)
}

internal fun parseInstant(value: String): Instant {
    return try {
        Instant.parse(value)
    }catch (e: DateTimeParseException) {
        throw ClassCastException(e.message)
    }
}

internal fun parseLocalDate(value: String): LocalDate {
    return try {
        value.parseDate()
    }catch (e: DateTimeParseException) {
        throw ClassCastException(e.message)
    }
}

/**
 * 将构造参数上的校验注解编译成可复用的校验器。没有校验注解时返回null。
 */
internal fun compileValidator(annotations: List<Annotation>): FieldValidator? {
    val notBlank = annotations.firstOrNull { it is NotBlank } as NotBlank?
    val length = annotations.firstOrNull { it is Length } as Length?
    val range = annotations.firstOrNull { it is Range } as Range?
    val min = annotations.firstOrNull { it is Min } as Min?
    val excludeEnum = annotations.firstOrNull { it is ExcludeEnum } as ExcludeEnum?
    if(notBlank == null && length == null && range == null && min == null && excludeEnum == null) {
        return null
    }
    return FieldValidator(notBlank != null, length?.value, range, min?.value, excludeEnum?.excludes)
}

internal class FieldValidator(
    private val notBlank: Boolean,
    private val maxLength: Int?,
    private val range: Range?,
    private val min: Int?,
    private val excludes: Array<String>?
) {
    fun validate(value: Any) {
        when (value) {
            is String -> {
                if(notBlank && value.isBlank()) throw Exception("cannot be blank.")
                if(maxLength != null && value.length > maxLength) throw Exception("cannot longer than ${value.length}.")
            }
            is Number -> {
                val i = value.toInt()
                if(range != null && (i > range.max || i < range.min)) throw Exception("must be in range [${range.min}, ${range.max}].")
                if(min != null && i < min) throw Exception("must be greater than ${min}.")
            }
            is Enum<*> -> {
                if(excludes != null) {
                    for(exclude in excludes) {
                        if(value.name.equals(exclude, ignoreCase = true)) throw Exception("cannot be excluded value '$value'.")
                    }
                }
            }
        }
    }
}

/**
 * 按字段当前值执行校验。Opt只校验已给出且非null的内部值。
 */
internal fun validateParsedValue(validator: FieldValidator?, fieldName: String, value: Any?) {
    if(validator == null) return
    val target = if(value is Opt<*>) {
        if(value.value != null) value.value as Any else return
    }else{
        value ?: return
    }
    try {
        validator.validate(target)
    }catch (e: Exception) {
        throw be(ParamTypeError(fieldName, e.message ?: "validation failed."))
    }
}

private val enumConstantCache = ConcurrentHashMap<Class<*>, Map<String, Any>>()

private fun enumConstantsOf(enumClass: Class<*>): Map<String, Any> {
    return enumConstantCache.computeIfAbsent(enumClass) {
        @Suppress("UNCHECKED_CAST")
        (enumClass.enumConstants as Array<Enum<*>>).associateBy { constant -> constant.name.uppercase() }
    }
}
