<script setup lang="ts">
import { BasePane } from "@/components/layout"
import { ThumbnailImage } from "@/components/universal"
import { IllustDetailTab, IllustTabAction } from "@/components-module/common"
import { useDetailPane } from "@/services/main/find-similar"
import FindSimilarTabResolve from "./FindSimilarTabResolve.vue"

const { detail, selector: { selected, selectedIndex }, openImagePreview } = useDetailPane()

</script>

<template>
    <BasePane :show-close-button="false">
        <template #title>
            <p :class="$style.title">
                <span v-if="selected.length > 1">已选择<b>{{selected.length}}</b>项</span>
                <i v-else-if="selected.length <= 0">未选择任何项</i>
            </p>
        </template>
        <template #top>
            <ThumbnailImage class="is-cursor-zoom-in" :aspect="1" :file="detail?.filePath.thumbnail" :draggable-file="detail?.filePath.original" :drag-icon-file="detail?.filePath.sample" @click="openImagePreview"/>
        </template>

        <template v-if="selected.length > 1">
            <IllustTabAction :selected="selected" :selected-index="selectedIndex"/>
            <FindSimilarTabResolve/>
        </template>
        <IllustDetailTab v-else-if="detail" :detail-id="detail.id" :type="detail.type" tab-scope="find-similar"/>
        <p v-else :class="$style.empty">选择一项以查看详情</p>
    </BasePane>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.title
    display: flex
    align-items: center
    height: 100%
    margin: 0
    padding: 0 size.$spacing-2
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

    b
        margin: 0 0.2em
        color: var(--color-text)
        font-weight: 650

    i
        font-style: normal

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
