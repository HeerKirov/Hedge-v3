<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue"
import { Button } from "@/components/universal"
import { PlayBoard } from "@/components/data"
import { ZoomController } from "@/components-business/top-bar"
import { useAssets, useAppEnv, useDarwinWindowed } from "@/functions/app"
import { windowManager } from "@/modules/window"
import { useGlobalKey } from "@/modules/keyboard"
import { useMouseHover } from "@/utils/sensors"
import { usePreviewWindowContext } from "./preview/context"

const { displayFile, metrics, subMetrics, zoomEnabled, zoomValue, prev, next, jump } = usePreviewWindowContext()
const { assetsUrl } = useAssets()
const { platform } = useAppEnv()
const hasDarwinBorder = useDarwinWindowed()

const uiVisible = ref(true)
const uiHover = useMouseHover()
const arrowLeftHover = useMouseHover()
const arrowRightHover = useMouseHover()
let hideTimer: number | undefined

const showUi = () => {
    uiVisible.value = true
    scheduleHide()
}

const scheduleHide = () => {
    if(hideTimer !== undefined) window.clearTimeout(hideTimer)
    hideTimer = window.setTimeout(() => {
        if(!uiHover.hover.value && !arrowLeftHover.hover.value && !arrowRightHover.hover.value) {
            uiVisible.value = false
        }
    }, 1800)
}

const onUiEnter = () => {
    uiHover.onMouseover()
    showUi()
}

const onUiLeave = () => {
    uiHover.onMouseleave()
    scheduleHide()
}

scheduleHide()
onBeforeUnmount(() => {
    if(hideTimer !== undefined) window.clearTimeout(hideTimer)
})

useGlobalKey(e => {
    if(e.key === "Escape") {
        windowManager.close()
        e.stopPropagation()
        e.preventDefault()
        return
    }

    const backward = e.key === "ArrowLeft" || e.key === "ArrowUp"
    const forward = e.key === "ArrowRight" || e.key === "ArrowDown"
    if(!backward && !forward) return

    if(e.shiftKey) {
        jump(backward ? -5 : 5)
    }else if(e.altKey) {
        if(backward) prev(true)
        else next(true)
    }else if(backward) {
        prev()
    }else{
        next()
    }
    e.stopPropagation()
    e.preventDefault()
})
</script>

<template>
    <div :class="$style.window" @mousemove="showUi">
        <div :class="[$style['drag-bar'], 'app-region', {[$style['darwin-border']]: hasDarwinBorder}]"/>

        <PlayBoard v-if="displayFile"
                   :src="assetsUrl(displayFile)"
                   :zoom-value="zoomValue"
                   :click-to-pause="true"
                   :dblclick-to-play="false"
                   v-model:zoom-enabled="zoomEnabled"/>
        <p v-else :class="$style.empty">没有可显示的图像</p>

        <div :class="[$style.toolbar, {[$style.hidden]: !uiVisible, [$style['has-win-buttons']]: platform !== 'darwin'}]"
             @mouseenter="onUiEnter" @mouseleave="onUiLeave">
            <div :class="$style.metrics">
                <span>{{metrics.current}} / {{metrics.total}}</span>
                <span v-if="subMetrics" :class="$style.sub">{{subMetrics.current}} / {{subMetrics.total}}</span>
            </div>
            <ZoomController :disabled="!zoomEnabled" v-model:value="zoomValue"/>
        </div>

        <div :class="$style['left-area']" @mouseover="arrowLeftHover.onMouseover(); showUi()" @mouseleave="arrowLeftHover.onMouseleave(); scheduleHide()">
            <Button v-if="arrowLeftHover.hover.value" :class="$style.arrow" square round size="large" icon="angle-left" @click.stop="prev()"/>
        </div>
        <div :class="$style['right-area']" @mouseover="arrowRightHover.onMouseover(); showUi()" @mouseleave="arrowRightHover.onMouseleave(); scheduleHide()">
            <Button v-if="arrowRightHover.hover.value" :class="$style.arrow" square round size="large" icon="angle-right" @click.stop="next()"/>
        </div>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.window
    position: relative
    width: 100vw
    height: 100vh
    overflow: hidden
    background-color: var(--color-bg)

.drag-bar
    position: absolute
    top: 0
    left: 0
    right: 0
    height: size.$title-bar-height
    z-index: 3
    &.darwin-border
        border-top-left-radius: size.$radius-size-darwin
        border-top-right-radius: size.$radius-size-darwin

.toolbar
    position: absolute
    top: size.$spacing-3
    left: 50%
    transform: translateX(-50%)
    z-index: 4
    display: flex
    align-items: center
    gap: size.$spacing-2
    padding: size.$spacing-1 size.$spacing-2
    border-radius: size.$radius-size-large
    background-color: color-mix(in srgb, var(--color-bg) 82%, transparent)
    box-shadow: 0 1px 8px rgba(0, 0, 0, 0.12)
    transition: opacity 0.18s ease
    -webkit-app-region: none
    &.has-win-buttons
        top: calc(#{size.$title-bar-height} + #{size.$spacing-2})
    &.hidden
        opacity: 0
        pointer-events: none

.metrics
    display: flex
    flex-direction: column
    justify-content: center
    min-width: 4.5rem
    padding: 0 size.$spacing-2
    text-align: center
    line-height: 1.15
    font-variant-numeric: tabular-nums

.sub
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.empty
    display: flex
    align-items: center
    justify-content: center
    height: 100%
    margin: 0
    color: var(--color-text-secondary)

.left-area
    position: absolute
    left: 0
    top: 0
    bottom: 25%
    width: calc(#{size.$element-height-large} + #{size.$spacing-4 * 2})
    z-index: 2
    > .arrow
        position: absolute
        left: 0
        top: 66.7%
        width: size.$element-height-large
        height: #{size.$element-height-large * 2}
        transform: translateY(-50%)
        border-radius: 0 50% 50% 0

.right-area
    position: absolute
    right: 0
    top: 0
    bottom: 25%
    width: calc(#{size.$element-height-large} + #{size.$spacing-4 * 2})
    z-index: 2
    > .arrow
        position: absolute
        right: 0
        top: 66.7%
        width: size.$element-height-large
        height: #{size.$element-height-large * 2}
        transform: translateY(-50%)
        border-radius: 50% 0 0 50%
</style>
