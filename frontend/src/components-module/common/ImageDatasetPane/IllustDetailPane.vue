<script setup lang="ts">
import { BasePane } from "@/components/layout"
import { ThumbnailImage } from "@/components/universal"
import { useIllustDetailPane } from "@/services/main/illust"
import { useInspectContextNullable } from "@/components-module/inspect"
import { CollectionStrip } from "@/components-module/inspect"
import IllustDetailTab from "./IllustDetailTab.vue"
import IllustTabAction from "./IllustTabAction.vue"

defineProps<{
    /**
     * 场景：表明该组件所处的位置，以便根据位置对某些表单组件进行特化处理。
     */
    scene?: "CollectionDetail" | "CollectionPane"
    /**
     * 启用选项卡状态共享。使用相同的scopeName的详情侧边栏会共享。此状态共享不会持久化，仅存活到窗口结束。
     */
    tabScope?: string
}>()

defineEmits<{
    (e: "close"): void
}>()

const { detail, selector: { selected, selectedIndex }, parent, openImagePreview } = useIllustDetailPane()
const inspect = useInspectContextNullable()

</script>

<template>
    <div :class="$style['pane-root']">
        <template v-if="inspect?.active.value">
            <div :class="$style['inspect-detail']">
                <BasePane :show-close-button="false">
                    <template #title>
                        <p :class="$style.title">
                            <span v-if="selected.length > 1">已选择<b>{{selected.length}}</b>项</span>
                            <i v-else-if="selected.length <= 0">未选择任何项</i>
                        </p>
                    </template>

                    <IllustTabAction v-if="selected.length > 1" :selected :selectedIndex :parent/>
                    <IllustDetailTab v-else-if="detail" :detail-id="detail.id" :type="detail.type" :scene :tabScope/>
                    <p v-else :class="$style.empty">选择一项以查看详情</p>
                </BasePane>
            </div>
            <CollectionStrip/>
        </template>
        <BasePane v-else :class="$style['browse-pane']" :show-close-button="false">
            <template #title>
                <p :class="$style.title">
                    <span v-if="selected.length > 1">已选择<b>{{selected.length}}</b>项</span>
                    <i v-else-if="selected.length <= 0">未选择任何项</i>
                </p>
            </template>

            <template #top>
                <ThumbnailImage class="is-cursor-zoom-in" :aspect="1"
                                :file="detail?.filePath.thumbnail" :draggable-file="detail?.filePath.original"
                                :drag-icon-file="detail?.filePath.sample" @click="openImagePreview"/>
            </template>

            <IllustTabAction v-if="selected.length > 1" :selected :selectedIndex :parent/>
            <IllustDetailTab v-else-if="detail" :detail-id="detail.id" :type="detail.type" :scene :tabScope/>
            <p v-else :class="$style.empty">选择一项以查看详情</p>
        </BasePane>
        <div v-if="inspect" v-show="inspect.active.value" id="inspect-grid" :class="$style['inspect-grid']"/>
    </div>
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

.pane-root
    display: flex
    flex-direction: column
    height: 100%
    background-color: var(--color-sidebar)

.browse-pane
    flex: 1 1 auto
    min-height: 0
    height: 100%

.inspect-detail
    flex: 1 1 auto
    min-height: 0
    overflow: hidden

    > *
        height: 100%

.inspect-grid
    position: relative
    flex: 0 0 42%
    min-height: 160px
    overflow: hidden
    border-top: solid var(--hairline) var(--color-separator)
</style>
