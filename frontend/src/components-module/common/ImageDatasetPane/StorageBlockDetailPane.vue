<script setup lang="ts">
import { BasePane } from "@/components/layout"
import { Icon, Button } from "@/components/universal"
import { useBlockDetailPane } from "@/services/main/file-storage"
import { numbers } from "@/utils/primitives"
import { datetime } from "@/utils/datetime"

defineEmits<{
    (e: "close"): void
    (e: "open-block", block: string): void
}>()

const { data, loading, selector: { selected } } = useBlockDetailPane()

const sizeLabel = (n: number) => numbers.toBytesDisplay(n)

</script>

<template>
    <BasePane @close="$emit('close')">
        <template #title>
            <p :class="$style.title">
                <span v-if="selected.length > 1">已选择<b>{{ selected.length }}</b>项</span>
                <i v-else-if="selected.length <= 0">未选择任何项</i>
            </p>
        </template>
        <p v-if="loading && !data" :class="$style.empty">加载中…</p>
        <div v-else-if="!!data" :class="$style.pane">
            <section :class="$style.card">
                <p :class="[$style.name, 'selectable', 'word-wrap-anywhere']">区块 {{ data.name }}</p>
                <p :class="$style.meta">文件数 {{ data.fileCount }} 项</p>
                <p :class="$style.meta">合计大小 {{ sizeLabel(data.totalSize) }}</p>
                <p :class="$style.meta">最后修改 {{ datetime.toSimpleFormat(data.lastModified) }}</p>
            </section>
            <section :class="$style.card">
                <h3 :class="$style.label">属性</h3>
                <div :class="$style.row">
                    <span>含压缩包</span>
                    <Icon v-if="data.hasZipFile" icon="archive" class="has-text-success"/>
                    <span v-else :class="$style.muted">否</span>
                </div>
                <div :class="$style.row">
                    <span>含子目录</span>
                    <Icon v-if="data.hasDirectory" icon="folder-open" class="has-text-success"/>
                    <span v-else :class="$style.muted">否</span>
                </div>
            </section>
            <Button :class="$style.open" type="primary" mode="light" size="small" icon="folder-open" @click="$emit('open-block', data.name)">
                打开此块
            </Button>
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
    font-size: size.$font-size-h4
    font-weight: 650
    line-height: 1.3

.meta
    margin: size.$spacing-2 0 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.label
    margin: 0 0 size.$spacing-2
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    font-weight: 600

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

.muted
    color: var(--color-text-secondary)

.open
    width: 100%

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
