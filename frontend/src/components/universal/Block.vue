<script setup lang="ts">
import { computed, useCssModule } from "vue"
import { Colors } from "@/constants/ui"

const props = defineProps<{
    color?: Colors
    mode?: "std" | "transparent" | "light" | "filled" | "shadow"
    overflow?: "hidden" | "auto" | "default"
}>()

const style = useCssModule()

const divClass = computed(() => ([
    style.block,
    props.color ? style[`is-color-${props.color}`] : null,
    props.overflow && props.overflow !== "default" ? style[`is-overflow-${props.overflow}`] : null,
    style[`color-mode-${props.mode ?? "std"}`]
]))

</script>

<template>
    <div :class="divClass">
        <slot/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/color"
@use "@/styles/base/size"

.block
    border-radius: size.$radius-size-very-large
    position: relative
    box-sizing: border-box

.is-overflow-hidden
    overflow: hidden
.is-overflow-auto
    overflow: auto

.color-mode-std
    background-color: var(--color-grouped)
    color: var(--color-text)
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            background-color: color-mix(in srgb, var(--color-#{$name}) 14%, var(--color-grouped))

.color-mode-transparent
    color: var(--color-text)
    border: solid 1px var(--color-border)
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            border-color: var(--color-#{$name})

.color-mode-light
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            border: solid 1px color-mix(in srgb, var(--color-#{$name}) 35%, transparent)
            color: var(--color-#{$name})
            background-color: color-mix(in srgb, var(--color-#{$name}) 12%, transparent)

.color-mode-filled
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            color: var(--color-text-inverted)
            background-color: var(--color-#{$name})

.color-mode-shadow
    color: var(--color-text)
    background-color: var(--color-block)
    box-shadow: var(--shadow-overlay)
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            color: var(--color-text-inverted)
            background: var(--color-#{$name})
</style>
