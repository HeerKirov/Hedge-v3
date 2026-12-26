<script setup lang="ts">
import { BasePane } from "@/components/layout"
import { ThumbnailImage, Icon, Starlight } from "@/components/universal"
import { DescriptionDisplay, TagmeInfo, MetaTagListDisplay, TimeGroupDisplay, SourceInfo, FileInfoDisplay, PartitionTimeDisplay } from "@/components-business/form-display"
import { FavoriteEditor } from "@/components-business/form-editor"
import { useTrashDetailPane } from "@/services/main/trash"
import { datetime } from "@/utils/datetime"

defineEmits<{
    (e: "close"): void
}>()

const { data, path, selector: { selected } } = useTrashDetailPane()

const remain = (remainingTime: number | null) => {
    if(remainingTime === null) {
        return ""
    }else if(remainingTime <= 0) {
        return "待清理"
    }else if(remainingTime <= 1000 * 60 * 60 * 24) {
        return "剩余不足1天"
    }else{
        return `剩余${Math.floor(remainingTime / (1000 * 60 * 60 * 24))}天`
    }
}

</script>

<template>
    <BasePane :show-close-button="false">
        <template #title>
            <p :class="$style.title">
                <i v-if="selected.length > 1">已选择{{selected.length}}项</i>
                <i v-else-if="selected.length === 0">未选择任何项</i>
            </p>
        </template>
        <template #top>
            <ThumbnailImage :aspect="1" :file="data?.filePath.thumbnail" :draggable-file="data?.filePath.original" :drag-icon-file="data?.filePath.sample"/>
        </template>

        <div v-if="!!data" :class="$style.pane">
            <div :class="$style.header">
                <span :class="$style.identity"><Icon icon="id-card"/><b class="selectable">{{path}}</b></span>
                <span v-if="data.remainingTime !== null" :class="$style.remain">{{ remain(data.remainingTime) }}</span>
            </div>
            <section v-if="data.score || data.favorite || data.description" :class="$style.card">
                <div v-if="data.score || data.favorite" :class="$style.rating">
                    <Starlight :value="data.score"/>
                    <FavoriteEditor :value="data.favorite"/>
                </div>
                <DescriptionDisplay v-if="data.description" :value="data.description" new-skin/>
            </section>
            <section :class="$style.card">
                <FileInfoDisplay :extension="data.extension" :play-type="data.playType" :file-size="data.size" :resolution-height="data.resolutionHeight" :resolution-width="data.resolutionWidth" :video-duration="data.videoDuration"/>
                <PartitionTimeDisplay :class="$style['time-block']" :partition-time="data.partitionTime" :order-time="data.orderTime"/>
                <TimeGroupDisplay :create-time="data.createTime" :update-time="data.updateTime"/>
                <p :class="$style.trashed">删除时间 {{datetime.toSimpleFormat(data.trashedTime)}}</p>
            </section>
            <section v-if="data.source !== null" :class="$style.card">
                <SourceInfo :source="data.source"/>
            </section>
            <section v-if="data.tagme.length > 0 || data.topics.length || data.authors.length || data.tags.length" :class="$style.card">
                <TagmeInfo v-if="data.tagme.length > 0" :class="$style.tagme" :value="data.tagme"/>
                <MetaTagListDisplay v-if="data.topics.length || data.authors.length || data.tags.length" :topics="data.topics" :authors="data.authors" :tags="data.tags" self-is="IMAGE" category="self"/>
            </section>
        </div>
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

    i
        font-style: normal

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4

.header
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-2
    padding: 0 size.$spacing-1

.identity
    display: inline-flex
    align-items: center
    gap: size.$spacing-2
    min-width: 0

.remain
    flex: 0 0 auto
    color: var(--color-warning)
    font-size: size.$font-size-small

.card
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.rating
    display: flex
    align-items: center
    justify-content: space-between
    margin-bottom: size.$spacing-2

.time-block
    display: block
    margin-top: size.$spacing-2

.trashed
    margin: size.$spacing-2 0 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.tagme
    display: block
    margin-bottom: size.$spacing-2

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
