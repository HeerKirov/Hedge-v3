<script setup lang="ts">
import { Icon } from "@/components/universal"

defineProps<{
    icon?: string
    num?: number | null
    fixed?: "right-top"
}>()

</script>

<template>
    <div :class="{[$style.badge]: true, [$style['fixed-right-top']]: fixed === 'right-top'}">
        <Icon class="mr-half" :icon="icon ?? 'images'"/>{{num}}
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/color"
@use "@/styles/base/size"

.badge
    padding: 0.125rem 0.4rem
    border-radius: size.$radius-size-round
    color: #ffffff
    background-color: rgba(0, 0, 0, 0.58)
    font-size: size.$font-size-tiny
    line-height: 1.3
    backdrop-filter: blur(8px)
    &.fixed-right-top
        position: absolute
        right: 0.3rem
        top: 0.3rem
</style>