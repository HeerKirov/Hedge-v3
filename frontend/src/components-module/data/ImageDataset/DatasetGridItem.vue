<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { Icon } from "@/components/universal"
import { platform } from "@/functions/ipc-client"
import { toRef } from "@/utils/reactivity"
import { useInspectContextNullable } from "@/components-module/inspect/context"
import { useCheckBoxEvents, useDatasetContext, useDragEvents, useDropEvents } from "./context"

const props = defineProps<{
    item: unknown
    index: number
}>()

const dataRef = toRef(props, "item")
const indexRef = toRef(props, "index")

const { queryInstance, selector, keyOf, dblClick: emitDblClick, rightClick: emitRightClick, drag } = useDatasetContext()
const inspect = useInspectContextNullable()

const currentSelected = computed(() => selector.selected.value.find(i => i === keyOf(props.item)) !== undefined)
const inspectActive = computed(() => inspect?.active.value === true)
const inspectMultiNav = computed(() => inspectActive.value && selector.selected.value.length > 1)
const currentInspected = computed(() => inspect?.itemFocusActive.value === true && inspect.currentItem.value?.id === keyOf(props.item))

const { isMouseOver, checkboxDrop, checkAreaEvents, checkBoxEvents } = useCheckBoxEvents({selector, keyOf, dataRef, indexRef})

const dragEvents = useDragEvents({
    queryInstance, keyOf,
    draggable: drag.draggable.value,
    selected: selector.selected,
    selectedIndex: selector.selectedIndex,
    byType: drag.byType,
    dataRef: () => dataRef,
    dataMap: images => (images as any)
})

const { isLeftDragover, isRightDragover, leftDropEvents, rightDropEvents } = useDropEvents({
    droppable: drag.droppable,
    draggingFromLocal: drag.draggingFromLocal,
    byType: drag.byType,
    indexRef: () => indexRef,
    onDrop: drag.dropData,
    elseProcess: checkboxDrop
})

const click = (e: MouseEvent) => {
    // 追加添加的任意选择项都会排列在选择列表的最后
    // 选择任意项都会使其成为last selected
    if(e.shiftKey) {
        selector.shiftSelect(props.index, keyOf(props.item)).finally()
    }else if((e.metaKey && platform === "darwin") || (e.ctrlKey && platform !== "darwin")) {
        selector.appendSelect(props.index, keyOf(props.item))
    }else{
        selector.select(props.index, keyOf(props.item))
    }
}

const dblClick = (e: MouseEvent) => {
    if(e.ctrlKey || e.shiftKey || e.metaKey) return
    emitDblClick(keyOf(props.item), e.altKey)
}

const rightClick = (e: MouseEvent) => {
    emitRightClick(props.item, e.altKey ? {alt: e.altKey} : undefined)
}

const itemRef = ref<HTMLElement>()
const contentRef = ref<HTMLElement>()
const containFit = ref(false)

let resizeObserver: ResizeObserver | null = null
let mutationObserver: MutationObserver | null = null

const readFitType = () => {
    const root = itemRef.value?.closest("[data-fit-type]") as HTMLElement | null
    containFit.value = root?.dataset.fitType === "contain"
    return root
}

const layoutContainImage = () => {
    const content = contentRef.value
    if(content == null) return
    const img = content.querySelector("img")
    if(img == null) return
    if(!containFit.value) {
        img.style.width = ""
        img.style.height = ""
        return
    }
    const box = img.parentElement
    if(box == null) return
    const boxWidth = box.clientWidth
    const boxHeight = box.clientHeight
    const imageWidth = img.naturalWidth
    const imageHeight = img.naturalHeight
    if(boxWidth <= 0 || boxHeight <= 0 || imageWidth <= 0 || imageHeight <= 0) return
    const scale = Math.min(boxWidth / imageWidth, boxHeight / imageHeight)
    img.style.width = `${imageWidth * scale}px`
    img.style.height = `${imageHeight * scale}px`
}

const syncContainLayout = () => {
    readFitType()
    layoutContainImage()
}

onMounted(() => {
    syncContainLayout()
    if(contentRef.value != null) {
        resizeObserver = new ResizeObserver(() => layoutContainImage())
        resizeObserver.observe(contentRef.value)
        contentRef.value.addEventListener("load", layoutContainImage, true)
    }
    const root = readFitType()
    if(root != null) {
        mutationObserver = new MutationObserver(() => syncContainLayout())
        mutationObserver.observe(root, {attributes: true, attributeFilter: ["data-fit-type"]})
    }
})

onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    mutationObserver?.disconnect()
    contentRef.value?.removeEventListener("load", layoutContainImage, true)
})

watch(() => props.item, () => nextTick(syncContainLayout))

</script>

<template>
    <div ref="itemRef" :class="{[$style.item]: true, [$style['inspect-multi']]: inspectMultiNav, [$style.dimmed]: inspectMultiNav && !currentSelected}" @click="click" @contextmenu="rightClick" @dblclick="dblClick" v-bind="dragEvents">
        <div ref="contentRef" :class="{[$style.content]: true, [$style['is-contain']]: containFit}">
            <slot :selected="currentSelected"/>
        </div>
        <div v-if="currentSelected" :class="{[$style.selected]: true, [$style.current]: currentInspected}"><div :class="$style['internal-border']"/></div>
        <div v-if="isLeftDragover" :class="$style['left-drop-tooltip']"/>
        <div v-if="isRightDragover" :class="$style['right-drop-tooltip']"/>
        <div :class="$style['left-touch']" v-bind="leftDropEvents">
            <div :class="$style['checkbox-touch-area']" v-bind="checkAreaEvents">
                <div :class="{[$style.checkbox]: true, 'opacity': !isMouseOver}" v-bind="checkBoxEvents">
                    <Icon icon="plus"/>
                </div>
            </div>
        </div>
        <div :class="$style['right-touch']" v-bind="rightDropEvents"/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/color"
@use "@/styles/base/size"

.item
    position: relative
    height: 0
    width: calc(100% / var(--var-column-num))
    padding: calc(50% / var(--var-column-num)) 0
    > .content
        position: absolute
        top: 3px
        bottom: 3px
        left: 3px
        right: 3px
        display: flex
        align-items: center
        justify-content: center
        border-radius: size.$radius-size-std
        overflow: hidden
        transition: opacity size.$duration-fast size.$ease-std, filter size.$duration-fast size.$ease-std
        &.is-contain
            overflow: visible

            img
                max-width: 100%
                max-height: 100%
                object-fit: contain
                border-radius: size.$radius-size-std
                box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08), 0 2px 5px rgba(0, 0, 0, 0.05)

                @media (prefers-color-scheme: dark)
                    box-shadow: 0 0 0 var(--hairline) rgba(255, 255, 255, 0.12), 0 1px 3px rgba(0, 0, 0, 0.40)

    > .selected
        position: absolute
        top: 0
        bottom: 0
        left: 0
        right: 0
        margin: 3px
        border: solid 2px var(--color-primary)
        border-radius: size.$radius-size-std
        background-color: color-mix(in srgb, var(--color-primary) 18%, transparent)
        pointer-events: none

        > .internal-border
            display: none

        &.current
            border-width: 3px
            background-color: color-mix(in srgb, var(--color-primary) 28%, transparent)
            box-shadow: 0 0 0 2px var(--color-sidebar), 0 0 0 4px var(--color-primary)

    &.inspect-multi
        > .selected
            border-width: 2px
            background-color: color-mix(in srgb, var(--color-primary) 24%, transparent)
            box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-primary) 70%, transparent)

            &.current
                border-width: 3px
                background-color: color-mix(in srgb, var(--color-primary) 32%, transparent)
                box-shadow: 0 0 0 2px var(--color-sidebar), 0 0 0 5px var(--color-primary)

    &.dimmed
        > .content
            opacity: 0.38
            filter: saturate(0.65)

        &:hover > .content
            opacity: 0.72
            filter: saturate(0.9)

    //分侧的点击浮层(用于判断拖放位置)
    > .left-touch
        position: absolute
        top: 0
        bottom: 0
        left: 0
        width: 50%
    > .right-touch
        position: absolute
        top: 0
        bottom: 0
        right: 0
        width: 50%

    //两侧的拖放提示条
    > .left-drop-tooltip
        z-index: 1
        position: absolute
        top: 0
        bottom: 0
        left: -2px
        width: 5px
        background-color: rgba(127, 127, 127, 0.6)
    > .right-drop-tooltip
        z-index: 1
        position: absolute
        top: 0
        bottom: 0
        right: -3px
        width: 5px
        background-color: rgba(127, 127, 127, 0.6)

    .checkbox-touch-area
        position: absolute
        top: 0
        left: 0
        width: 100%
        height: 50%

        .checkbox
            position: absolute
            left: 11px
            top: 11px
            width: 22px
            height: 22px
            padding: 0
            display: flex
            align-items: center
            justify-content: center
            color: #ffffff
            border-radius: size.$radius-size-round
            border: none
            background-color: rgba(0, 0, 0, 0.48)
            backdrop-filter: blur(10px)
            box-shadow: 0 0 0 var(--hairline) rgba(255, 255, 255, 0.18)
            > svg
                width: 11px
                height: 11px
</style>
