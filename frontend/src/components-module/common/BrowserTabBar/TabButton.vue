<script setup lang="ts">
import { toRef } from "vue"
import { Button } from "@/components/universal"
import { Tab } from "@/modules/browser"
import { useDraggingTab } from "./context"

const props = defineProps<{
    tab: Tab
}>()

const emit = defineEmits<{
    (e: "active", tabIndex: number): void
    (e: "close", tab: Tab): void
    (e: "contextmenu", tab: Tab): void
}>()

const { dragEnter, dragLeave, dragOver, dragStart, dragEnd } = useDraggingTab(toRef(props, "tab"))

const mouseUp = (e: MouseEvent) => {
    if(e.button === 1) {
        emit("close", props.tab)
    }
}

</script>

<template>
    <div :class="[{[$style.active]: tab.active}, $style.tab, 'no-app-region']"
           draggable="true" @dragstart="dragStart" @dragend="dragEnd"
           @dragenter="dragEnter" @dragleave="dragLeave" @dragover="dragOver"
           @click="$emit('active', tab.index)" @mouseup="mouseUp" @contextmenu="$emit('contextmenu', tab)">
        <span class="no-wrap overflow-ellipsis">{{ tab.title ?? "无标题" }}</span>
        <Button v-if="tab.active" :class="$style.close" size="tiny" square icon="close" @click.stop="$emit('close', tab)"/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.tab
    flex: 0 1 auto
    position: relative
    display: flex
    flex-wrap: nowrap
    align-items: center
    justify-content: space-between
    padding: 0 6px 0 size.$spacing-3
    border-radius: size.$radius-size-std
    width: 180px
    height: #{size.$title-bar-height - size.$spacing-2 * 2}
    font-weight: 600
    cursor: pointer
    transition: background-color size.$duration-fast size.$ease-std, color size.$duration-fast size.$ease-std

    &.active
        background-color: var(--color-grouped)
        color: var(--color-text)

    &:not(.active)
        font-weight: 500
        color: var(--color-text-secondary)
        background-color: transparent

        &:hover
            background-color: var(--color-fill-hover)
            color: var(--color-text)

    > .close
        font-size: size.$font-size-small
        flex: 0 0 auto
</style>
