<script setup lang="ts">
import { computed } from "vue"
import { BasePane } from "@/components/layout"
import { Icon, ThumbnailImage } from "@/components/universal"
import { FileInfoDisplay } from "@/components-business/form-display"
import { useFileDetailPane } from "@/services/main/file-storage"
import { datetime } from "@/utils/datetime"

defineEmits<{
    (e: "close"): void
}>()

const { data, loading, selector: { selected } } = useFileDetailPane()

const previewFile = computed(() => data.value?.filepath.thumbnail ?? data.value?.filepath.sample ?? null)

</script>

<template>
    <BasePane @close="$emit('close')">
        <template #title>
            <p :class="$style.title">
                <span v-if="selected.length > 1">已选择<b>{{ selected.length }}</b>项</span>
                <i v-else-if="selected.length <= 0">未选择任何项</i>
            </p>
        </template>
        <template #top>
            <ThumbnailImage class="is-cursor-zoom-in" :aspect="1" :file="previewFile"
                            :draggable-file="data?.filepath.original ?? null" :drag-icon-file="data?.filepath.sample ?? data?.filepath.thumbnail ?? null"
                            :original-filename="data?.fileName ?? null"/>
        </template>

        <p v-if="loading && !data" :class="$style.empty">加载中…</p>
        <div v-else-if="!!data" :class="$style.pane">
            <section :class="$style.card">
                <p :class="[$style.name, 'selectable', 'word-wrap-anywhere']">{{ data.fileName }}</p>
                <FileInfoDisplay :class="$style['file-info']" :extension="data.extension.toLowerCase()" :play-type="data.playType" :file-size="data.size" :resolution-width="data.resolutionWidth" :resolution-height="data.resolutionHeight"/>
                <p :class="$style.meta">创建时间 {{ datetime.toSimpleFormat(data.createTime) }}</p>
            </section>
            <section :class="$style.card">
                <div :class="$style.row">
                    <span>已生成Thumbnail</span>
                    <Icon v-if="data.hasThumbnail" icon="check" class="has-text-success"/>
                    <Icon v-else icon="times" class="has-text-secondary"/>
                </div>
                <div :class="$style.row">
                    <span>已生成Sample</span>
                    <Icon v-if="data.hasSample" icon="check" class="has-text-success"/>
                    <Icon v-else icon="times" class="has-text-secondary"/>
                </div>
                <div v-if="data.inBlockDirectory" :class="$style.row">
                    <span>未被打包归档</span>
                    <Icon icon="folder-open" class="has-text-warning"/>
                </div>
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

    b
        margin: 0 0.2em
        color: var(--color-text)
        font-weight: 650

    i
        font-style: normal

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4

.card
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.name
    margin: 0
    font-weight: 650
    line-height: 1.35

.file-info
    display: block
    margin-top: size.$spacing-2

.meta
    margin: size.$spacing-2 0 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.row
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-3
    padding: size.$spacing-2 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

    & + &
        box-shadow: inset 0 var(--hairline) 0 var(--color-separator)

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
