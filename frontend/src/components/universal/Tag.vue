<script setup lang="ts">
import { computed, useCssModule } from "vue"
import { Colors } from "@/constants/ui"
import { Icon } from "@/components/universal"

const props = defineProps<{
    color?: Colors | null
    lineStyle?: "solid" | "double" | "dashed" | "dotted" | "none"
    clickable?: boolean
    icon?: string
    tailIcon?: string
    brackets?: "()" | "{}" | "[]" | string
}>()

const style = useCssModule()

const spanClass = computed(() => [
    style.tag,
    props.lineStyle && props.lineStyle !== "solid" ? style[`is-${props.lineStyle}`] : null,
    props.color ? style[`is-color-${props.color}`] : null
])

</script>

<template>
    <component :is="clickable ? 'a' : 'span'" :class="spanClass">
        <b v-if="brackets" class="mr-1">{{brackets.slice(0, 1)}}</b>
        <Icon v-if="icon" :icon="icon"/>
        <slot/>
        <b v-if="brackets" class="ml-1">{{brackets.slice(1)}}</b>
        <Icon v-if="tailIcon" :icon="tailIcon"/>
    </component>
</template>

<style module lang="sass">
@use "@/styles/base/size"
@use "@/styles/base/color"

.tag
    display: inline-flex
    align-items: center
    gap: 0.25em
    white-space: nowrap
    padding: 0.1em 0.55em
    border-radius: size.$radius-size-round
    border: solid 1px transparent
    background-color: var(--color-fill-hover)
    color: var(--color-text)
    line-height: 1.45
    transition: background-color size.$duration-fast size.$ease-std, color size.$duration-fast size.$ease-std

.is-double,
.is-dashed,
.is-dotted
    background-color: transparent
    border-color: var(--color-border)

.is-double
    border-style: double
.is-dashed
    border-style: dashed
.is-dotted
    border-style: dotted
.is-none
    background-color: transparent
    padding-left: 0
    padding-right: 0

a.tag
    &:hover
        background-color: var(--color-fill-active)
    &:active
        filter: brightness(0.97)

@each $name, $color in color.$light-mode-colors
    .is-color-#{$name}
        color: var(--color-#{$name})
        background-color: color-mix(in srgb, var(--color-#{$name}) 14%, transparent)
        &.is-double,
        &.is-dashed,
        &.is-dotted
            background-color: transparent
            border-color: var(--color-#{$name})
        &.is-none
            background-color: transparent
    a.is-color-#{$name}
        &:hover
            background-color: color-mix(in srgb, var(--color-#{$name}) 22%, transparent)
        &:active
            background-color: color-mix(in srgb, var(--color-#{$name}) 28%, transparent)
</style>
