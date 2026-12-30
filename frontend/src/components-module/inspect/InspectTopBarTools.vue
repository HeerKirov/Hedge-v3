<script setup lang="ts">
import { Separator } from "@/components/universal"
import { ZoomController } from "@/components-business/top-bar"
import { useInspectContext } from "./context"

const inspect = useInspectContext()
const { metrics, subMetrics, selectionMetrics, zoomEnabled, zoomValue } = inspect
</script>

<template>
    <div :class="$style.metrics">
        <span>{{metrics.current}} / {{metrics.total}}</span>
        <span v-if="subMetrics" :class="$style.sub">{{subMetrics.current}} / {{subMetrics.total}}</span>
        <span v-else-if="selectionMetrics && inspect.itemFocusActive.value" :class="$style.sub">{{selectionMetrics.current}} / {{selectionMetrics.total}}</span>
    </div>
    <ZoomController :disabled="!zoomEnabled" v-model:value="zoomValue"/>
    <Separator/>
</template>

<style module lang="sass">
@use "@/styles/base/size"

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
</style>
