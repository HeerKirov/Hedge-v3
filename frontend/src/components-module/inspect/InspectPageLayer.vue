<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue"
import { useCurrentTab } from "@/modules/browser"
import { useInspectContextNullable } from "./context"
import InspectMain from "./InspectMain.vue"
import InspectKeyboard from "./InspectKeyboard.vue"

const INSPECT_TRANSITION_MS = 200

const inspect = useInspectContextNullable()
const tab = useCurrentTab()
const browseHost = ref<HTMLElement>()
const overlayVisible = ref(false)
let dockTimer: number | undefined

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

const clearDockTimer = () => {
    if(dockTimer !== undefined) {
        window.clearTimeout(dockTimer)
        dockTimer = undefined
    }
}

const dockGrid = () => {
    inspect?.setGridDocked(true)
    inspect?.revealCurrent().finally()
}

const finishExit = async () => {
    if(inspect?.active.value) return
    await inspect?.revealCurrent()
    if(!inspect?.active.value) overlayVisible.value = false
}

watch(() => inspect?.active.value ?? false, active => {
    clearDockTimer()
    if(active) {
        overlayVisible.value = true
        if(prefersReducedMotion()) {
            dockGrid()
        }else{
            inspect?.setGridDocked(false)
            dockTimer = window.setTimeout(dockGrid, INSPECT_TRANSITION_MS)
        }
    }else{
        inspect?.setGridDocked(false)
        if(!overlayVisible.value) return
        if(prefersReducedMotion()) {
            finishExit().finally()
        }else{
            dockTimer = window.setTimeout(() => finishExit().finally(), INSPECT_TRANSITION_MS)
        }
    }
}, {immediate: true})

onUnmounted(() => {
    clearDockTimer()
    inspect?.setGridDocked(false)
})

const showDataset = computed(() => {
    if(!inspect?.active.value) return true
    if(!inspect.gridDocked.value) return true
    return inspect.gridNavActive.value
})
const teleportTo = computed(() => {
    if(inspect?.gridDocked.value && inspect.gridHost.value && inspect.active.value) {
        // 切到其他标签时侧栏只是隐藏。这时继续把网格停在侧栏宿主里，避免来回搬动导致滚动位置丢失。
        if(inspect.gridNavActive.value || !(tab?.active.value ?? true)) return inspect.gridHost.value
    }
    return browseHost.value
})

watch(() => inspect?.gridHost.value ?? null, host => {
    if(host && inspect?.active.value && inspect.gridDocked.value) {
        inspect.revealCurrent().finally()
    }
})

watch(() => tab?.activePage.value ?? true, activePage => {
    if(!activePage || !inspect?.active.value) return
    // 历史页的侧栏现在会保持挂载。已经停靠的网格不必重新定位。
    if(inspect.gridDocked.value && inspect.gridHost.value) return
    if(prefersReducedMotion()) {
        dockGrid()
    }else if(!inspect.gridDocked.value) {
        inspect.setGridDocked(false)
        clearDockTimer()
        dockTimer = window.setTimeout(dockGrid, INSPECT_TRANSITION_MS)
    }else{
        inspect.revealCurrent().finally()
    }
})
</script>

<template>
    <div :class="$style.layer">
        <Transition :enter-active-class="$style['overlay-enter-active']"
                    :leave-active-class="$style['overlay-leave-active']"
                    :enter-from-class="$style['overlay-enter-from']"
                    :leave-to-class="$style['overlay-leave-to']">
            <InspectMain v-if="overlayVisible"/>
        </Transition>
        <div v-show="showDataset" ref="browseHost" :class="$style['browse-host']">
            <Teleport v-if="browseHost && teleportTo" defer :to="teleportTo">
                <slot/>
            </Teleport>
        </div>
        <InspectKeyboard v-if="inspect?.active.value"/>
    </div>
</template>

<style module lang="sass">
.layer
    position: relative
    width: 100%
    height: 100%

.browse-host
    width: 100%
    height: 100%

.overlay-enter-active
    transition: opacity 200ms ease, transform 200ms ease

.overlay-leave-active
    transition: opacity 180ms ease, transform 180ms ease

.overlay-enter-from,
.overlay-leave-to
    opacity: 0
    transform: scale(0.985)

@media (prefers-reduced-motion: reduce)
    .overlay-enter-active,
    .overlay-leave-active
        transition: none

    .overlay-enter-from,
    .overlay-leave-to
        opacity: 1
        transform: none
</style>
