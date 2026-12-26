<script setup lang="ts">
import { nextTick } from "vue"
import { Button, Separator } from "@/components/universal"
import { BottomLayout } from "@/components/layout"
import { useBrowserTabs } from "@/modules/browser"
import { useFetchReactive } from "@/functions/fetch"
import { FindSimilarResult } from "@/functions/http-client/api/find-similar"
import { useAssets } from "@/functions/app"
import { usePanelState } from "@/services/base/panel-state"

const { newTab } = useBrowserTabs()
const { assetsUrl } = useAssets()
const panel = usePanelState()

const { data } = useFetchReactive({
    get: client => async () => {
        const res = await client.findSimilar.result.list({limit: 30, offset: 0})
        return res.ok ? {...res, data: res.data.result} : res
    },
    eventFilter: ["entity/find-similar-result/created", "entity/find-similar-result/updated", "entity/find-similar-result/deleted"],
})

const items = data

const summaryText = (item: FindSimilarResult) => item.summaryType.map(t => ({"EQUIVALENCE": "相同", "SIMILAR": "内容相似", "RELATED": "关系接近"}[t])).join("、")

const openPage = async (route: {routeName: string, path?: number}) => {
    newTab(route)
    await nextTick()
    panel.restorePagePanel()
}

const openList = () => openPage({routeName: "FindSimilar"})
const openDetail = (id: number) => openPage({routeName: "FindSimilarDetail", path: id})
</script>

<template>
    <BottomLayout>
        <template #top>
            <div :class="$style.header">
                <span class="is-font-size-large">相似项</span>
                <Button icon="maximize" @click="openList">详细</Button>
            </div>
            <Separator direction="horizontal" :spacing="0"/>
        </template>

        <div :class="$style.body">
            <div v-for="item in items ?? []" :key="item.id" :class="$style.item" @click="openDetail(item.id)">
                <div :class="$style.examples">
                    <img v-for="image in item.images.slice(0, 3)" :key="image.id" :class="$style.example" :src="assetsUrl(image.filePath?.sample)" alt=""/>
                </div>
                <div :class="$style.meta">
                    <p>{{ summaryText(item) }}</p>
                    <p class="secondary-text">{{ item.images.length }} 项</p>
                </div>
            </div>
            <p v-if="!(items?.length)" class="has-text-centered secondary-text mt-4">
                <i>未发现任何查找结果</i>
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

.body
    padding: size.$spacing-2

.item
    display: flex
    gap: size.$spacing-2
    padding: size.$spacing-1
    border-radius: size.$radius-size-std
    cursor: pointer
    &:hover
        background-color: rgba(45, 50, 55, 0.09)
        @media (prefers-color-scheme: dark)
            background-color: rgba(255, 255, 255, 0.09)

.examples
    display: flex
    gap: 2px
    flex: 0 0 auto

.example
    width: 36px
    height: 36px
    object-fit: cover
    border-radius: size.$radius-size-small

.meta
    min-width: 0
</style>
