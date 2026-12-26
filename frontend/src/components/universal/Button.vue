<script setup lang="ts">
import { computed, useCssModule } from "vue"
import { Icon } from "@/components/universal"
import { Colors } from "@/constants/ui"

const props = defineProps<{
    icon?: string
    iconSpin?: boolean
    endIcon?: string
    mode?: "transparent" | "light" | "filled"
    type?: Colors
    size?: "std" | "tiny" | "small" | "large"
    square?: boolean
    round?: boolean
    disabled?: boolean
}>()

const style = useCssModule()

const buttonClass = computed(() => [
    style.button,
    style[`is-size-${props.size ?? "std"}`],
    style[`color-mode-${props.type && props.mode ? props.mode : "transparent"}`],
    props.type ? style[`is-color-${props.type}`] : null,
    props.square ? style.square : null,
    props.round ? style.round : null
])

</script>

<template>
    <button :class="buttonClass" :disabled="disabled">
        <Icon v-if="icon" :class="$style.icon" :icon="icon" :spin="iconSpin"/>
        <slot/>
        <Icon v-if="endIcon" :class="$style['end-icon']" :icon="endIcon"/>
    </button>
</template>

<style module lang="sass">
@use "sass:math"
@use "@/styles/base/size"
@use "@/styles/base/color"

.button
    position: relative
    box-sizing: border-box
    vertical-align: middle
    border-radius: size.$radius-size-std
    padding: 0 0.9em
    gap: size.$spacing-1
    transition: background-color size.$duration-fast size.$ease-std, color size.$duration-fast size.$ease-std, box-shadow size.$duration-fast size.$ease-std
    &.square
        padding: 0 0
    &.round
        border-radius: size.$radius-size-round
    .end-icon
        position: absolute
        right: calc(math.div(size.$element-height-small, 2) - 0.5rem)
        top: calc(math.div(size.$element-height-small, 2) - 0.5rem + 1px)

.is-size-tiny
    font-size: size.$font-size-tiny
    height: size.$element-height-tiny
    line-height: size.$element-height-tiny
    border-radius: size.$radius-size-small
    &.square
        width: size.$element-height-tiny
.is-size-small
    font-size: size.$font-size-small
    height: size.$element-height-small
    line-height: size.$element-height-small
    &.square
        width: size.$element-height-small
.is-size-std
    font-size: size.$font-size-std
    height: size.$element-height-std
    line-height: size.$element-height-std
    &.square
        width: size.$element-height-std
.is-size-large
    font-size: size.$font-size-large
    height: size.$element-height-large
    line-height: size.$element-height-large
    &.square
        width: size.$element-height-large

.color-mode-transparent
    background-color: transparent
    &:hover:not([disabled])
        background-color: var(--color-fill-hover)
    &:active:not([disabled])
        background-color: var(--color-fill-active)
    &[disabled]
        color: var(--color-text-secondary)
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}:not([disabled])
            color: var(--color-#{$name})
            &:hover:not([disabled])
                background-color: color-mix(in srgb, var(--color-#{$name}) 16%, transparent)
            &:active:not([disabled])
                background-color: color-mix(in srgb, var(--color-#{$name}) 24%, transparent)

.color-mode-light
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            color: var(--color-#{$name})
            background-color: color-mix(in srgb, var(--color-#{$name}) 14%, transparent)
            &:hover:not([disabled])
                background-color: color-mix(in srgb, var(--color-#{$name}) 20%, transparent)
            &:active:not([disabled])
                background-color: color-mix(in srgb, var(--color-#{$name}) 28%, transparent)
            &[disabled]
                color: var(--color-text-secondary)

.color-mode-filled
    @each $name, $color in color.$light-mode-colors
        &.is-color-#{$name}
            color: var(--color-text-inverted)
            background-color: var(--color-#{$name})
            &:hover:not([disabled])
                filter: brightness(1.06)
            &:active:not([disabled])
                filter: brightness(0.96)
            &[disabled]
                opacity: 0.45
                filter: none

@media (prefers-color-scheme: dark)
    .color-mode-filled
        &.is-color-warning,
        &.is-color-yellow
            color: #1d1d1f
</style>
