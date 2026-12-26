<script setup lang="ts">
import { ref, watch } from "vue"

const props = defineProps<{
    value?: boolean
    disabled?: boolean
}>()

const emit = defineEmits<{
    (e: "update:value", value: boolean): void
}>()

const value = ref(props.value)

watch(() => props.value, v => value.value = v)

const onUpdate = (e: Event) => {
    value.value = (e.target as HTMLInputElement).checked
    emit("update:value", value.value)
}

</script>

<template>
    <label :class="{[$style.radio]: true, [$style.disabled]: disabled}">
        <input type="radio" :checked="value" :disabled="disabled" @change="onUpdate"/>
        <slot/>
    </label>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.radio
    cursor: pointer
    display: inline-flex
    align-items: center
    gap: 0.4em
    line-height: 1.2
    position: relative
    input[type=radio]
        appearance: none
        cursor: pointer
        flex: 0 0 auto
        width: 16px
        height: 16px
        margin: 0
        border-radius: size.$radius-size-round
        border: 1.5px solid var(--color-border)
        background-color: var(--color-block)
        transition: border-color size.$duration-fast size.$ease-std, box-shadow size.$duration-fast size.$ease-std
        &:checked
            border-color: var(--color-primary)
            box-shadow: inset 0 0 0 4px var(--color-primary)
        &:focus-visible
            box-shadow: var(--focus-ring)
        &:checked:focus-visible
            box-shadow: inset 0 0 0 4px var(--color-primary), var(--focus-ring)
    &.disabled
        cursor: default
        opacity: 0.5
        input[type=radio]
            cursor: default
</style>
