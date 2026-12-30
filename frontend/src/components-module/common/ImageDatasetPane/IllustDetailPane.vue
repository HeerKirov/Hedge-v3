<script setup lang="ts">
import { computed } from "vue"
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

const showBatchPane = computed(() => {
    if(inspect?.active.value) return inspect.batchFocusActive.value
    return selected.value.length > 1
})

const setInspectGridHost = (el: unknown) => {
    inspect?.setGridHost(el instanceof HTMLElement ? el : null)
}

</script>

<template>
    <div :class="$style['pane-root']">
        <Transition :enter-active-class="$style['pane-enter-active']"
                    :leave-active-class="$style['pane-leave-active']"
                    :enter-from-class="$style['pane-enter-from']"
                    :leave-to-class="$style['pane-leave-to']">
            <div v-if="inspect?.active.value" :class="$style['inspect-stack']">
                <div :class="$style['inspect-detail']">
                    <BasePane :show-close-button="false">
                        <template #title>
                            <p :class="$style.title">
                                <span v-if="selected.length > 1">已选择<b>{{selected.length}}</b>项</span>
                                <i v-else-if="selected.length <= 0">未选择任何项</i>
                            </p>
                        </template>

                        <IllustTabAction v-if="showBatchPane" :selected :selectedIndex :parent/>
                        <IllustDetailTab v-else-if="detail" :detail-id="detail.id" :type="detail.type" :scene :tabScope/>
                        <p v-else :class="$style.empty">选择一项以查看详情</p>
                    </BasePane>
                </div>
                <CollectionStrip/>
                <div :ref="setInspectGridHost" :class="$style['inspect-grid']"/>
            </div>
        </Transition>
        <Transition :enter-active-class="$style['pane-enter-active']"
                    :leave-active-class="$style['pane-leave-active']"
                    :enter-from-class="$style['pane-enter-from']"
                    :leave-to-class="$style['pane-leave-to']">
            <BasePane v-if="!inspect?.active.value" :class="$style['browse-pane']" :show-close-button="false">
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

                <IllustTabAction v-if="showBatchPane" :selected :selectedIndex :parent/>
                <IllustDetailTab v-else-if="detail" :detail-id="detail.id" :type="detail.type" :scene :tabScope/>
                <p v-else :class="$style.empty">选择一项以查看详情</p>
            </BasePane>
        </Transition>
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
    position: relative
    display: flex
    flex-direction: column
    height: 100%
    background-color: var(--color-sidebar)

.browse-pane
    position: absolute
    inset: 0
    min-height: 0

.inspect-stack
    position: absolute
    inset: 0
    display: flex
    flex-direction: column
    min-height: 0
    container-type: inline-size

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
    transition: opacity 160ms ease

    &:empty
        opacity: 0

// 详情区在内容宽度达到 500px 后拆成两列，对应侧栏约 532px（含左右内边距）。
// 拆列后详情变矮，把多出来的高度分给网格。
@container (min-width: 532px)
    .inspect-grid
        flex-basis: 55%

.pane-enter-active,
.pane-leave-active
    transition: opacity 200ms ease

.pane-enter-from,
.pane-leave-to
    opacity: 0

@media (prefers-reduced-motion: reduce)
    .pane-enter-active,
    .pane-leave-active,
    .inspect-grid
        transition: none

    .pane-enter-from,
    .pane-leave-to
        opacity: 1

    .inspect-grid:empty
        opacity: 1
</style>
