<script setup lang="ts">
import { Button } from "@/components/universal"
import { PlayBoard } from "@/components/data"
import { useAssets } from "@/functions/app"
import { useMouseHover } from "@/utils/sensors"
import { useInspectContext } from "./context"
import { useInspectMainMenu } from "./main-menu"

const inspect = useInspectContext()
const { displayFile, zoomValue, zoomEnabled, exit, prevCollectionOrItem, nextCollectionOrItem } = inspect
const { assetsUrl } = useAssets()
const { popup } = useInspectMainMenu()

const arrowLeftHover = useMouseHover()
const arrowRightHover = useMouseHover()
</script>

<template>
    <div :class="$style.main" @dblclick="exit" @contextmenu.prevent="popup">
        <PlayBoard v-if="displayFile"
                   :src="assetsUrl(displayFile)"
                   :zoom-value="zoomValue"
                   :click-to-pause="true"
                   :dblclick-to-play="false"
                   v-model:zoom-enabled="zoomEnabled"/>
        <p v-else :class="$style.empty">未选择任何项</p>
        <div :class="$style['left-area']" @mouseover="arrowLeftHover.onMouseover" @mouseleave="arrowLeftHover.onMouseleave" @dblclick.stop>
            <Button v-if="arrowLeftHover.hover.value" :class="$style.arrow" square round size="large" icon="angle-left" @click.stop="prevCollectionOrItem()"/>
        </div>
        <div :class="$style['right-area']" @mouseover="arrowRightHover.onMouseover" @mouseleave="arrowRightHover.onMouseleave" @dblclick.stop>
            <Button v-if="arrowRightHover.hover.value" :class="$style.arrow" square round size="large" icon="angle-right" @click.stop="nextCollectionOrItem()"/>
        </div>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.main
    position: absolute
    inset: 0
    z-index: 1
    background-color: var(--color-bg)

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
