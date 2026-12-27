<script setup lang="ts">
import { toRef } from "vue"
import { Button, Icon } from "@/components/universal"
import { Tab } from "@/modules/browser"
import { useDraggingTab } from "./context"

const props = defineProps<{
    tab: Tab
}>()

const emit = defineEmits<{
    (e: "active", tabIndex: number): void
    (e: "jump", tab: Tab, el: HTMLElement): void
    (e: "close", tab: Tab): void
    (e: "contextmenu", tab: Tab): void
}>()

const { dragEnter, dragLeave, dragOver, dragStart, dragEnd } = useDraggingTab(toRef(props, "tab"))

const onClick = (e: MouseEvent) => {
    if(props.tab.active) {
        emit("jump", props.tab, e.currentTarget as HTMLElement)
    }else{
        emit("active", props.tab.index)
    }
}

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
           @click="onClick" @mouseup="mouseUp" @contextmenu="$emit('contextmenu', tab)">
        <span :class="$style.title" class="no-wrap overflow-ellipsis">{{ tab.title ?? "无标题" }}</span>
        <span v-if="tab.active" :class="$style.actions">
            <Icon :class="$style.jump" icon="caret-down"/>
            <Button :class="$style.close" size="tiny" square icon="close" @click.stop="$emit('close', tab)"/>
        </span>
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
    gap: size.$spacing-1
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

    > .title
        flex: 1 1 auto
        min-width: 0

    > .actions
        flex: 0 0 auto
        display: flex
        align-items: center

    .jump
        flex: 0 0 auto
        font-size: size.$font-size-small
        opacity: 0
        transform: translateX(6px)
        transition: opacity size.$duration-std size.$ease-std, transform size.$duration-std size.$ease-std

    &.active:hover .jump
        opacity: 0.7
        transform: translateX(0)

    .close
        font-size: size.$font-size-small
        flex: 0 0 auto
</style>
