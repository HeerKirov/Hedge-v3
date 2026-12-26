<script setup lang="ts">
import { ref } from "vue"
import { NumberInput } from "@/components/form"

const props = defineProps<{
    state: {total: number, offset: number, limit: number} | null
}>()

const emit = defineEmits<{
    (e: "navigate", offset: number): void
}>()

const editMode = ref(false)
const editValue = ref(1)

const edit = () => {
    editValue.value = (props.state?.offset ?? 0) + 1
    editMode.value = true
}

const submit = () => {
    const offset = editValue.value - 1
    const navigateValue = offset < 0 ? 0 : props.state !== null && offset >= props.state.total ? props.state.total - 1 : offset
    emit("navigate", navigateValue)
    editMode.value = false
}

</script>

<template>
    <div :class="$style.root">
        <NumberInput v-if="editMode" :class="$style.editor" size="small" width="half" :min="1" v-model:value="editValue" auto-focus @enter="editMode = false" @blur="submit"/>
        <button v-else-if="state !== null && state.total > 0" type="button" :class="$style.range" @click="edit">{{state.offset + 1}}–{{state.offset + state.limit < state.total ? state.offset + state.limit : state.total}}</button>
        <span v-else :class="$style.range">0–0</span>
        <span :class="$style.slash">/</span>
        <span :class="$style.total">{{state?.total ?? 0}}</span>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.root
    margin: 0 size.$spacing-2
    display: flex
    align-items: center
    flex: 0 0 auto
    height: size.$element-height-std
    padding: 0 10px
    border-radius: size.$radius-size-std
    background-color: var(--color-grouped)
    font-variant-numeric: tabular-nums
    font-size: size.$font-size-std
    line-height: 1
    color: var(--color-text-secondary)

.range
    appearance: none
    border: none
    background: transparent
    padding: 0
    margin: 0
    color: var(--color-text)
    font: inherit
    font-weight: 600
    letter-spacing: -0.01em
    cursor: text
    &:hover
        color: var(--color-primary)

.slash
    margin: 0 6px
    opacity: 0.4
    font-weight: 500

.total
    font-weight: 500
    color: var(--color-text-secondary)

.editor
    height: 24px !important
    min-width: 3.2em
    padding: 0 6px !important
    background-color: var(--color-bg) !important
</style>
