<script setup lang="ts">
import { ref, watch } from "vue"
import { useKeyDeclaration } from "@/modules/keyboard"

const props = defineProps<{
    value?: number | null | undefined
    max?: number
    min?: number
    step?: number
    disabled?: boolean
    updateOnInput?: boolean
}>()

const emit = defineEmits<{
    (e: "update:value", value: number): void
}>()

watch(() => props.value, () => { value.value = props.value ?? undefined })

const value = ref(props.value ?? undefined)

const onUpdate = (e: InputEvent) => {
    const newValue = parseInt((e.target as HTMLInputElement).value)
    if(!isNaN(newValue)) {
        value.value = newValue
        emit("update:value", value.value)
    }
}

//按键事件处理
const keyDeclaration = useKeyDeclaration()

const onKeydown = (e: KeyboardEvent) => {
    if(!keyDeclaration.primitiveValidator(e)) {
        e.stopPropagation()
        e.stopImmediatePropagation()
    }
}

const events = {[props.updateOnInput ? "onInput" : "onChange"]: onUpdate, onKeydown}

</script>

<template>
    <input type="range" :class="$style.range" :max="max" :min="min" :step="step" :disabled="disabled" :value="value" v-bind="events"/>
</template>

<style module lang="sass">
@use "sass:math"
@use "@/styles/base/size"

input[type="range"].range
    $height: 8px
    $margin: math.div(size.$element-height-std - $height, 2)
    -webkit-appearance: none
    margin: $margin 0.25rem
    height: $height
    box-sizing: border-box
    border-radius: size.$radius-size-round
    border: none
    background-color: var(--color-fill-active)

    &::-webkit-slider-thumb
        $size: 0.9rem
        $hover-scale: 0.08
        -webkit-appearance: none
        border-radius: size.$radius-size-round
        width: $size
        height: $size
        box-shadow: var(--shadow-soft)
        transition: transform size.$duration-fast size.$ease-std
        &:hover
            transform: scale(#{1 + $hover-scale})
        background-color: var(--color-primary)
        &:active
            filter: brightness(0.94)
</style>
