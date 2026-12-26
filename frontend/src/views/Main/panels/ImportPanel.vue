<script setup lang="ts">
import { computed, nextTick } from "vue"
import { Button, Separator, Icon } from "@/components/universal"
import { BottomLayout } from "@/components/layout"
import { FileWatcher } from "@/components-business/top-bar"
import { useBrowserTabs } from "@/modules/browser"
import { useFetchReactive } from "@/functions/fetch"
import { ImportRecord } from "@/functions/http-client/api/import"
import { useAssets } from "@/functions/app"
import { usePanelState } from "@/services/base/panel-state"
import { useImportFileWatcher, useImportService } from "@/services/main/import"

const { newTab } = useBrowserTabs()
const { assetsUrl } = useAssets()
const panel = usePanelState()
const { openDialog } = useImportService()
const { state, paths, setState } = useImportFileWatcher()

const importEvents = ["entity/import/created", "entity/import/updated", "entity/import/deleted"] as const

const { data: processing } = useFetchReactive({
    get: client => async () => {
        const res = await client.import.list({status: "PROCESSING", limit: 20, offset: 0})
        return res.ok ? {...res, data: res.data.result} : res
    },
    eventFilter: [...importEvents],
})

const { data: errors } = useFetchReactive({
    get: client => async () => {
        const res = await client.import.list({status: "ERROR", limit: 20, offset: 0})
        return res.ok ? {...res, data: res.data.result} : res
    },
    eventFilter: [...importEvents],
})

const { data: recent } = useFetchReactive({
    get: client => async () => {
        const res = await client.import.list({status: "COMPLETED", limit: 12, offset: 0, order: "-importTime"})
        return res.ok ? {...res, data: res.data.result} : res
    },
    eventFilter: [...importEvents],
})

const processingItems = computed(() => processing.value ?? [])
const errorItems = computed(() => errors.value ?? [])
const recentItems = computed(() => recent.value ?? [])

const openImport = async () => {
    newTab({routeName: "Import"})
    await nextTick()
    panel.restorePagePanel()
}

const thumbnailOf = (item: ImportRecord) => item.filePath?.thumbnail ? assetsUrl(item.filePath.thumbnail) : undefined
</script>

<template>
    <BottomLayout>
        <template #top>
            <div :class="$style.header">
                <span class="is-font-size-large">导入</span>
                <div :class="$style.actions">
                    <Button square icon="file" type="success" title="添加文件" @click="openDialog"/>
                    <FileWatcher v-if="state?.isOpen" compact :paths="paths" :statistic-count="state.statisticCount" :errors="state.errors" @stop="setState(false)"/>
                    <Button icon="maximize" @click="openImport">详细</Button>
                </div>
            </div>
            <Separator direction="horizontal" :spacing="0"/>
        </template>

        <div :class="$style.body">
            <p v-if="processingItems.length" :class="$style.section">正在导入</p>
            <div v-for="item in processingItems" :key="`p-${item.id}`" :class="$style.item">
                <img v-if="thumbnailOf(item)" :class="$style.thumb" :src="thumbnailOf(item)" alt=""/>
                <div v-else :class="$style['thumb-empty']"><Icon icon="circle-notch" spin/></div>
                <div :class="$style.meta">
                    <p :class="$style.name">{{ item.fileName ?? `#${item.id}` }}</p>
                    <p class="secondary-text">处理中</p>
                </div>
            </div>

            <p v-if="errorItems.length" :class="$style.section">导入错误</p>
            <div v-for="item in errorItems" :key="`e-${item.id}`" :class="$style.item" @click="openImport">
                <img v-if="thumbnailOf(item)" :class="$style.thumb" :src="thumbnailOf(item)" alt=""/>
                <div v-else :class="$style['thumb-empty']"><Icon icon="triangle-exclamation"/></div>
                <div :class="$style.meta">
                    <p :class="$style.name">{{ item.fileName ?? `#${item.id}` }}</p>
                    <p class="has-text-danger">导入失败</p>
                </div>
            </div>

            <p v-if="recentItems.length" :class="$style.section">最近导入</p>
            <div v-for="item in recentItems" :key="`r-${item.id}`" :class="$style.item" @click="openImport">
                <img v-if="thumbnailOf(item)" :class="$style.thumb" :src="thumbnailOf(item)" alt=""/>
                <div v-else :class="$style['thumb-empty']"><Icon icon="image"/></div>
                <div :class="$style.meta">
                    <p :class="$style.name">{{ item.fileName ?? `#${item.id}` }}</p>
                    <p class="secondary-text">已完成</p>
                </div>
            </div>

            <p v-if="!processingItems.length && !errorItems.length && !recentItems.length" class="has-text-centered secondary-text mt-4">
                <i>当前没有导入记录</i>
            </p>
        </div>
    </BottomLayout>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.header
    padding: size.$spacing-1 size.$spacing-2
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-1
    min-width: 0

.actions
    display: flex
    align-items: center
    gap: size.$spacing-1
    flex: 0 0 auto

.body
    padding: size.$spacing-2

.section
    margin: size.$spacing-2 0 size.$spacing-1
    font-weight: 600

.item
    display: flex
    align-items: center
    gap: size.$spacing-2
    padding: size.$spacing-1
    border-radius: size.$radius-size-std
    cursor: pointer
    &:hover
        background-color: rgba(45, 50, 55, 0.09)
        @media (prefers-color-scheme: dark)
            background-color: rgba(255, 255, 255, 0.09)

.thumb, .thumb-empty
    width: 40px
    height: 40px
    object-fit: cover
    border-radius: size.$radius-size-std
    flex: 0 0 auto

.thumb-empty
    display: flex
    align-items: center
    justify-content: center

.meta
    min-width: 0

.name
    overflow: hidden
    text-overflow: ellipsis
    white-space: nowrap
</style>
