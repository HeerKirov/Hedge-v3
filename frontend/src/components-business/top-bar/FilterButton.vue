<script setup lang="ts">
import { Icon } from "@/components/universal"
import { Colors } from "@/constants/ui"

defineProps<{
    icon?: string
    type?: Colors
    square?: boolean
}>()

</script>

<template>
    <div :class="$style['filter-button']">
        <div :class="{[$style.button]: true, [$style.square]: square, [`has-text-${type}`]: !!type}">
            <Icon v-if="icon" class="mr-1" :icon="icon"/>
            <slot/>
        </div>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.filter-button
    flex: 0 0 auto

.button
    box-sizing: border-box
    vertical-align: middle
    white-space: nowrap
    display: flex
    flex-wrap: nowrap
    align-items: center
    justify-content: center
    border-radius: size.$radius-size-std
    font-size: size.$font-size-std
    height: size.$element-height-std
    padding: 0 0.7em
    &.square
        width: size.$element-height-std
        padding: 0 0
    background-color: transparent
    color: var(--color-text)
    transition: background-color size.$duration-fast size.$ease-std
    &:hover
        background-color: var(--color-fill-hover)
    &:active
        background-color: var(--color-fill-active)
</style>
