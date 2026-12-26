<script setup lang="ts">
import { Icon } from "@/components/universal"

const props = defineProps<{
    expanded?: boolean
}>()

const emit = defineEmits<{
    (e: "update:expanded", value: boolean): void
}>()

const click = (e: MouseEvent) => {
    emit("update:expanded", !props.expanded)
    e.stopPropagation()
}

</script>

<template>
    <button :class="$style.button" @click="click">
        <Icon :icon="expanded ? 'caret-down' : 'caret-right'"/>
    </button>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.button
    display: inline-flex
    align-items: center
    justify-content: center
    width: 1.25em
    height: 1.25em
    padding: 0
    color: var(--color-text-secondary)
    background-color: transparent
    border-radius: size.$radius-size-small
    cursor: pointer
    transition: background-color size.$duration-fast size.$ease-std, color size.$duration-fast size.$ease-std

    &:hover
        color: var(--color-text)
        background-color: var(--color-fill-hover)
</style>
