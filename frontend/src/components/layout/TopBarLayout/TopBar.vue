<script setup lang="ts">
import { computed } from "vue"
import { useAppEnv, useFullscreen } from "@/functions/app"

// == Top Bar 通用顶栏内容布局 ==
// 在主要内容区域中隔出顶栏区域。
// 主要内容放入slot#default。

const props = defineProps<{
    isEmbed?: boolean
}>()

const { platform } = useAppEnv()

const fullscreen = useFullscreen()

const hasDarwinButton = computed(() => platform === "darwin" && !props.isEmbed && !fullscreen.value)

const hasWinButton = computed(() => platform === "win32" && !props.isEmbed && !fullscreen.value)

</script>

<template>
    <div :class="[{[$style['has-darwin-button']]: hasDarwinButton, [$style['has-win-button']]: hasWinButton}, $style['top-bar']]">
        <div :class="$style.content">
            <slot/>
        </div>
    </div>
</template>

<style module lang="sass">
@use "sass:math"
@use "@/styles/base/size"

$content-margin-size: math.div(size.$title-bar-height - size.$element-height-std, 2)

.top-bar
    -webkit-app-region: drag
    position: relative
    width: 100%
    height: size.$title-bar-height
    background-color: var(--color-bg)
    box-shadow: inset 0 calc(-1 * var(--hairline)) 0 var(--color-separator)

    &.has-darwin-button
        padding-left: size.$macos-buttons-width

    &.has-win-button
      padding-right: size.$win-buttons-width

.content
    position: absolute
    top: $content-margin-size
    height: size.$element-height-std
    right: size.$spacing-1
    left: $content-margin-size
    box-sizing: border-box

.top-bar.has-darwin-button > .content
    left: #{$content-margin-size + size.$macos-buttons-width}

.top-bar.has-win-button > .content
    right: #{$content-margin-size + size.$win-buttons-width}
</style>
