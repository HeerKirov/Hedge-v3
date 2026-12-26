<script setup lang="ts">
import { computed } from "vue"
import { useMenuContext } from "./context"

const props = defineProps<{
    id?: string
    label: string
}>()

const key = props.id ?? props.label

const { scopeStatus } = useMenuContext()

const isOpened = computed({
    get: () => scopeStatus[key] ?? true,
    set: value => { scopeStatus[key] = value }
})

</script>

<template>
    <div :class="$style.scope" @click="isOpened = !isOpened">
        <div :class="$style.separatorHeader"/>
        <span :class="$style.label">{{label}}</span>
        <div :class="$style.separator"/>
    </div>
    <slot v-if="isOpened"/>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.scope
    display: flex
    align-items: center
    border-radius: size.$radius-size-std
    margin-top: size.$spacing-1
    padding: 0 size.$spacing-1
    &:hover
        background-color: var(--color-fill-hover)
    &:active
        background-color: var(--color-fill-active)

.label
    font-size: size.$font-size-small
    flex: 1 0 auto
    margin: 0 size.$spacing-2
    color: var(--color-text-secondary)

.separator-header
    width: size.$spacing-3
    flex: 0 0 auto
    box-sizing: border-box
    display: inline-block
.separator
    width: 100%
    height: size.$spacing-2
    box-sizing: border-box
    display: inline-block
</style>
