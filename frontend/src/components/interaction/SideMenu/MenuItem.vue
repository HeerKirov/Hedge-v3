<script setup lang="ts">
import { computed, onBeforeMount, onUnmounted, useCssModule, watch } from "vue"
import { Icon } from "@/components/universal"
import { useDynamicPopupMenu } from "@/modules/popup-menu"
import { ContextMenuDefinition, installParentContext, MenuBadge, useMenuContext, useParentContext } from "./context"

const props = defineProps<{
    id: string
    label: string
    icon?: string
    badge?: MenuBadge
    disabled?: boolean
    contextMenu?: ContextMenuDefinition
}>()

const { itemStatus, selected, setSelected, commonContextMenu } = useMenuContext()

const parentContext = useParentContext()

const childrenContext = parentContext === undefined ? installParentContext() : undefined

const currentSelected = computed(() => selected.value === props.id)

const isOpened = computed({
    get: () => itemStatus[props.id] ?? true,
    set: value => { itemStatus[props.id] = value }
})

const click = (e: MouseEvent) => {
    if(!currentSelected.value) {
        setSelected(props.id)
    }
}

const clickCollapse = (e: MouseEvent) => {
    isOpened.value = !isOpened.value
    e.stopPropagation()
}

const badges = computed(() => {
    if(props.badge === null || props.badge === undefined) {
        return []
    }else if(typeof props.badge === "number" || typeof props.badge === "string") {
        return [{count: props.badge, type: "std" as const}]
    }else if(props.badge instanceof Array) {
        return props.badge
    }else{
        return [props.badge]
    }
})

const contextMenu = useDynamicPopupMenu(() => {
    const ctx = {id: props.id, label: props.label}
    const contextMenu = commonContextMenu(ctx)
    const selfContextMenu = props.contextMenu?.(ctx)
    return [
        ...(contextMenu ?? []),
        ...(contextMenu?.length && selfContextMenu?.length ? [{type: "separator"} as const] : []),
        ...(selfContextMenu ?? [])
    ]
})

const style = useCssModule()

const divClass = computed(() => [
    style.button,
    parentContext !== undefined ? style["sub-item"] : undefined,
    currentSelected.value ? style.selected : childrenContext?.subSelected?.value !== undefined ? style.subSelected : style.general
])

if(parentContext !== undefined) {
    watch(currentSelected, newVal => {
        if(newVal && parentContext.subSelected.value !== props.id) parentContext.subSelected.value = props.id
        else if(!newVal && parentContext.subSelected.value === props.id) parentContext.subSelected.value = undefined
    })
}

onBeforeMount(() => {
    if(parentContext !== undefined) parentContext.count.value += 1
})

onUnmounted(() => {
    if(parentContext !== undefined) parentContext.count.value -= 1
})

</script>

<template>
    <button :class="divClass" @click="click" @contextmenu="contextMenu.popup(undefined)">
        <Icon v-if="icon" class="flex-item no-grow-shrink" :icon="icon"/>
        <span class="ml-2 flex-item w-100">{{label}}</span>
        <span v-for="badge in badges" :class="[$style.badge, $style[badge.type]]">{{ badge.count }}</span>
        <span v-if="childrenContext?.count?.value" :class="$style.caret" @click="clickCollapse">
            <Icon :icon="isOpened ? 'caret-down' : 'caret-right'"/>
        </span>
    </button>
    <div v-show="isOpened">
        <slot/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.button
    box-sizing: border-box
    display: flex
    align-items: center
    justify-content: stretch
    white-space: nowrap
    overflow: hidden
    border-radius: size.$radius-size-std
    text-align: left
    margin-top: size.$spacing-1
    padding: 0 0.85em
    height: size.$element-height-std
    width: 100%
    font-size: size.$font-size-std
    transition: background-color size.$duration-fast size.$ease-std, color size.$duration-fast size.$ease-std
    &.sub-item
        margin-top: size.$spacing-half
        padding: 0 0.5em 0 1em
        height: size.$element-height-small
        > span:first-child
            margin-left: calc(1.25em + #{size.$spacing-2})

.general
    background-color: transparent
    color: var(--color-text)

.sub-selected
    background-color: transparent
    color: var(--color-primary)

.general,
.sub-selected
    &:hover:not([disabled])
        background-color: var(--color-fill-hover)
    &:active:not([disabled])
        background-color: var(--color-fill-active)
    &[disabled]
        color: var(--color-text-secondary)

.selected
    color: var(--color-text)
    background-color: var(--color-fill-active)
    &:hover:not([disabled])
        background-color: var(--color-fill-active)
    &:active:not([disabled])
        background-color: color-mix(in srgb, var(--color-text) 12%, transparent)
    &[disabled]
        color: var(--color-text-secondary)

.badge
    flex: 0 0 auto
    padding: 1px 6px
    margin-left: 2px
    border-radius: size.$radius-size-round
    font-weight: 650
    font-size: size.$font-size-tiny
    background-color: var(--color-fill-active)
    &.danger
        background-color: color-mix(in srgb, var(--color-danger) 18%, transparent)
        color: var(--color-danger)

.caret
    flex: 0 0 auto
    transform: translate(3px, 0px)
</style>
