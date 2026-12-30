<script setup lang="ts">
import { useGlobalKey } from "@/modules/keyboard"
import { useInspectContext } from "./context"

const inspect = useInspectContext()

useGlobalKey(e => {
    if(!inspect.active.value) return

    if(e.key === "Escape" || e.key === "Enter") {
        if(e.key === "Escape" && inspect.itemFocusActive.value && inspect.selectedNavActive.value) {
            inspect.focusBatch()
        }else{
            inspect.exit()
        }
        e.stopPropagation()
        e.preventDefault()
        return
    }
    if(e.key === "Space") {
        e.stopPropagation()
        e.preventDefault()
        return
    }

    const backward = e.key === "ArrowLeft" || e.key === "ArrowUp"
    const forward = e.key === "ArrowRight" || e.key === "ArrowDown"
    if(!backward && !forward) return

    if(e.altKey) {
        if(backward) inspect.prevCollectionOrItem(true)
        else inspect.nextCollectionOrItem(true)
        e.stopPropagation()
        e.preventDefault()
        return
    }

    if(inspect.selectedNavActive.value) {
        if(e.shiftKey) {
            if(inspect.gridNavActive.value) return
            inspect.jumpItems(backward ? -5 : 5)
            e.stopPropagation()
            e.preventDefault()
            return
        }
        if(backward) inspect.prevCollectionOrItem()
        else inspect.nextCollectionOrItem()
        e.stopPropagation()
        e.preventDefault()
        return
    }

    if(inspect.gridNavActive.value) {
        if(e.shiftKey) return
        if((e.key === "ArrowLeft" || e.key === "ArrowRight") && inspect.currentItem.value?.type === "COLLECTION") {
            if(e.key === "ArrowLeft") inspect.prevCollectionOrItem()
            else inspect.nextCollectionOrItem()
            e.stopPropagation()
            e.preventDefault()
        }
        return
    }

    if(e.shiftKey) {
        inspect.jumpItems(backward ? -5 : 5)
    }else if(backward) {
        inspect.prevCollectionOrItem()
    }else{
        inspect.nextCollectionOrItem()
    }
    e.stopPropagation()
    e.preventDefault()
})
</script>

<template>
    <span :class="$style.hidden"/>
</template>

<style module lang="sass">
.hidden
    display: none
</style>
