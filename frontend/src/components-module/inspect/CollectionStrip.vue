<script setup lang="ts">
import { nextTick, ref, watch } from "vue"
import { useAssets } from "@/functions/app"
import { useInspectContext } from "./context"

const inspect = useInspectContext()
const { assetsUrl } = useAssets()
const stripRef = ref<HTMLElement>()

watch(() => inspect.collectionIndex.value, async () => {
    await nextTick()
    const current = stripRef.value?.querySelector("[data-current='true']") as HTMLElement | null
    current?.scrollIntoView({inline: "nearest", block: "nearest"})
})
</script>

<template>
    <div v-if="inspect.itemFocusActive.value && inspect.currentItem.value?.type === 'COLLECTION'" ref="stripRef" :class="$style.strip">
        <button v-for="(item, index) in inspect.collectionChildren.value" :key="item.id" type="button"
                :class="{[$style.item]: true, [$style.current]: index === inspect.collectionIndex.value}"
                :data-current="index === inspect.collectionIndex.value ? 'true' : undefined"
                @click="inspect.setCollectionIndex(index)">
            <img :src="assetsUrl(item.filePath.sample)" :alt="`illust-${item.id}`"/>
        </button>
        <p v-if="inspect.collectionLoading.value && inspect.collectionChildren.value.length <= 0" :class="$style.loading">加载集合…</p>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.strip
    display: flex
    flex-wrap: nowrap
    flex-shrink: 0
    align-items: center
    gap: 5px
    overflow-x: auto
    overflow-y: hidden
    padding: 5px size.$spacing-2
    border-top: solid var(--hairline) var(--color-separator)
    background-color: var(--color-sidebar)

.item
    flex: 0 0 auto
    width: 70px
    height: 70px
    padding: 0
    border: solid 2px transparent
    border-radius: size.$radius-size-std
    background: transparent
    overflow: hidden
    cursor: pointer

    img
        width: 100%
        height: 100%
        object-fit: cover
        display: block

    &.current
        border-color: var(--color-primary)

.loading
    margin: 0
    align-self: center
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

// 详情拆成两列后侧栏更宽，横条和缩略图再放大到原来的 150%。
@container (min-width: 532px)
    .strip
        gap: 6px
        padding-top: 6px
        padding-bottom: 6px

    .item
        width: 84px
        height: 84px
</style>
