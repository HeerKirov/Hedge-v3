<script setup lang="ts">
import { TopBar } from "@/components/layout"

// == Top Bar Layout 顶栏结构布局 ==
// 将内容区分割为上面的顶栏和下面的主要内容区两部分。
// 顶栏内容放入slot#top-bar，主要内容放入slot#default。

defineProps<{
    expanded?: boolean
}>()

defineEmits<{
    (e: "update:expanded", v: boolean): void
}>()

</script>

<template>
    <div :class="$style['top-bar-layout']">
        <div :class="$style['main-content']">
            <slot/>
        </div>
        <transition :enter-active-class="$style['transition-active']" :leave-active-class="$style['transition-active']" :enter-from-class="$style['transition-goal']" :leave-to-class="$style['transition-goal']">
            <div v-if="expanded" :class="$style['expand-background']" @click="$emit('update:expanded', false)"/>
        </transition>
        <transition :enter-active-class="$style['transition-enter-active']" :leave-active-class="$style['transition-leave-active']" :enter-from-class="$style['transition-goal']" :leave-to-class="$style['transition-goal']">
            <div v-if="expanded" :class="$style['expand-area']">
                <slot name="expand"/>
            </div>
        </transition>
        <TopBar>
            <slot name="top-bar"/>
        </TopBar>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.top-bar-layout
    position: relative
    width: 100%
    height: 100%
    background-color: var(--color-bg)

    > .main-content
        position: absolute
        top: size.$title-bar-height
        left: 0
        right: 0
        bottom: 0

    > .expand-background
        position: absolute
        top: size.$title-bar-height
        left: 0
        right: 0
        bottom: 0
        background-color: var(--color-overlay)
        &.transition-active
            transition: opacity 0.3s
        &.transition-goal
            opacity: 0

    > .expand-area
        position: absolute
        top: size.$title-bar-height
        width: 100%
        min-height: 2rem
        max-height: calc(75% - #{size.$title-bar-height})

        background: var(--color-bg)
        box-shadow: var(--shadow-overlay)

        &.transition-enter-active
            transition: transform 0.15s ease-in
        &.transition-leave-active
            transition: transform 0.15s ease-out
        &.transition-goal
            transform: translateY(-100%)
</style>
