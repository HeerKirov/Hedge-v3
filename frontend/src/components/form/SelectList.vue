<script setup lang="ts" generic="T = string">

const props = defineProps<{
    items?: {label: string, value: T}[]
    value?: T
    index?: number
    allowCancel?: boolean
}>()

const emit = defineEmits<{
    (e: "update:value", v: T | undefined): void
    (e: "update:index", index: number | undefined): void
    (e: "click", v: T, index: number): void
}>()

defineSlots<{
    default(props: {key: string, index: number, value: T, label: string, selected: boolean, click: (e: MouseEvent) => void}): any
}>()

const select = (e: MouseEvent, v: T, idx: number) => {
    emit("update:value", v)
    emit("update:index", idx)
    emit("click", v, idx)
    if(props.allowCancel) {
        e.stopPropagation()
    }
}

const clear = () => {
    if(props.allowCancel) {
        emit("update:value", undefined)
        emit("update:index", undefined)
    }
}

</script>

<template>
    <div :class="$style.select" @click="clear">
        <slot v-for="(item, idx) in items"
              :key="`${item.value}`"
              :index="idx"
              :value="item.value"
              :label="item.label"
              :selected="index !== undefined ? (idx === index) : value !== undefined ? (item.value === value) : false"
              :click="(e: MouseEvent) => select(e, item.value, idx)">
            <div :class="{[$style.item]: true, [$style.selected]: index !== undefined ? (idx === index) : value !== undefined ? (item.value === value) : false}" @click="select($event, item.value, idx)">
                {{item.label}}
            </div>
        </slot>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.select
    box-sizing: border-box
    overflow-y: auto
    overflow-x: hidden
    border-radius: size.$radius-size-large
    background-color: var(--color-block)
    box-shadow: var(--shadow-overlay)
    padding: size.$spacing-1

    > .item
        padding: 0.45em 0.6em
        white-space: nowrap
        overflow: hidden
        border-radius: size.$radius-size-small
        background-color: transparent
        color: var(--color-text)
        cursor: pointer
        transition: background-color size.$duration-fast size.$ease-std
        &:hover
            background-color: var(--color-fill-hover)
        &.selected
            background-color: color-mix(in srgb, var(--color-primary) 14%, transparent)
            color: var(--color-primary)
</style>
