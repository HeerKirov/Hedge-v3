<script setup lang="ts">
import { computed, CSSProperties, onUnmounted, ref } from "vue"
import { usePanelState } from "@/services/base/panel-state"
import { PANEL_RAIL_WIDTH } from "./context"

const panel = usePanelState()

const areaRef = ref<HTMLElement>()
const resizing = ref(false)

const resizeAreaMouseDown = () => {
    resizing.value = true
    document.addEventListener("mousemove", mouseMove)
    document.addEventListener("mouseup", mouseUp)
}

const mouseMove = (e: MouseEvent) => {
    if(areaRef.value) {
        const rect = areaRef.value.getBoundingClientRect()
        const newWidth = rect.left + rect.width - PANEL_RAIL_WIDTH - e.pageX
        panel.setWidth(newWidth)
    }
}

const mouseUp = () => {
    resizing.value = false
    document.removeEventListener("mousemove", mouseMove)
    document.removeEventListener("mouseup", mouseUp)
}

onUnmounted(() => {
    document.removeEventListener("mousemove", mouseMove)
    document.removeEventListener("mouseup", mouseUp)
})

const contentStyle = computed<CSSProperties>(() => ({
    right: `${PANEL_RAIL_WIDTH + (panel.open.value ? panel.width.value : 0)}px`,
}))

const paneStyle = computed<CSSProperties>(() => ({
    width: `${panel.width.value}px`,
    right: `${PANEL_RAIL_WIDTH}px`,
}))

const resizeStyle = computed<CSSProperties>(() => ({
    right: `${PANEL_RAIL_WIDTH + panel.width.value}px`,
}))
</script>

<template>
    <div ref="areaRef" :class="{[$style['panel-layout']]: true, [$style.resizing]: resizing, [$style.instant]: panel.instantLayout.value}">
        <div :class="$style.content" :style="contentStyle">
            <slot/>
        </div>
        <div id="panel-pane" :class="{[$style.pane]: true, [$style.closed]: !panel.open.value}" :style="paneStyle" :aria-hidden="panel.open.value ? undefined : true">
            <slot name="pane"/>
        </div>
        <div v-show="panel.open.value" :class="$style['resize-area']" :style="resizeStyle" @mousedown="resizeAreaMouseDown"/>
        <div :class="$style.rail">
            <slot name="rail"/>
        </div>
    </div>
</template>

<style module lang="sass">

.panel-layout
    position: relative
    width: 100%
    height: 100%

    > .content
        position: absolute
        top: 0
        bottom: 0
        left: 0
        transition: right 200ms ease

    > .pane
        position: absolute
        top: 0
        bottom: 0
        overflow: hidden
        background-color: var(--color-sidebar)
        transition: width 200ms ease
        --color-grouped: var(--color-block)
        &.closed
            visibility: hidden
            pointer-events: none
        &::before
            content: ""
            position: absolute
            left: 0
            top: 0
            bottom: 0
            width: var(--hairline)
            background-color: var(--color-separator)
            pointer-events: none
            z-index: 4

    > .rail
        position: absolute
        top: 0
        bottom: 0
        right: 0
        width: 40px
        background-color: var(--color-sidebar)
        &::before
            content: ""
            position: absolute
            left: 0
            top: 0
            bottom: 0
            width: var(--hairline)
            background-color: var(--color-separator)
            pointer-events: none
            z-index: 4

    > .resize-area
        position: absolute
        top: 0
        bottom: 0
        width: 5px
        transform: translateX(3px)
        cursor: ew-resize
        transition: right 200ms ease

    &.resizing,
    &.instant
        > .content,
        > .pane,
        > .resize-area
            transition: none

@media (prefers-reduced-motion: reduce)
    .panel-layout
        > .content,
        > .pane,
        > .resize-area
            transition: none
</style>
