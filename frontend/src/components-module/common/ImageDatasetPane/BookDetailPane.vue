<script setup lang="ts">
import { BasePane } from "@/components/layout"
import { ThumbnailImage } from "@/components/universal"
import { useBookDetailPane } from "@/services/main/book"
import BookTabDetailInfo from "./BookTabDetailInfo.vue"

defineEmits<{
    (e: "close"): void
}>()

const { data } = useBookDetailPane()

</script>

<template>
    <BasePane :show-close-button="false">
        <template #top>
            <ThumbnailImage :aspect="1" :file="data?.filePath?.thumbnail" :draggable-file="data?.filePath?.original" :drag-icon-file="data?.filePath?.sample"/>
        </template>

        <BookTabDetailInfo :book="data"/>
        <p v-if="data === null" :class="$style.empty">选择一个画集以查看详情</p>
    </BasePane>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.empty
    display: flex
    align-items: center
    justify-content: center
    min-height: 120px
    padding: size.$spacing-4
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    text-align: center
</style>
