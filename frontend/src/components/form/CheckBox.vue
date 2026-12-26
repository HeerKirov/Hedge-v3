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
    <label :class="{[$style.checkbox]: true, [$style.disabled]: disabled}">
        <input type="checkbox" :checked="value" :disabled="disabled" @change="onUpdate"/>
        <slot/>
    </label>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.checkbox
    cursor: pointer
    display: inline-flex
    align-items: center
    gap: 0.4em
    line-height: 1.2
    position: relative
    input[type=checkbox]
        appearance: none
        cursor: pointer
        flex: 0 0 auto
        width: 16px
        height: 16px
        margin: 0
        border-radius: 5px
        border: 1.5px solid var(--color-border)
        background-color: var(--color-block)
        transition: background-color size.$duration-fast size.$ease-std, border-color size.$duration-fast size.$ease-std
        &:checked
            border-color: var(--color-primary)
            background-color: var(--color-primary)
            background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' d='M3.5 8.5 6.5 11.5 12.5 4.5'/></svg>")
            background-size: 12px 12px
            background-position: center
            background-repeat: no-repeat
        &:focus-visible
            box-shadow: var(--focus-ring)
    &.disabled
        cursor: default
        opacity: 0.5
        input[type=checkbox]
            cursor: default
</style>
