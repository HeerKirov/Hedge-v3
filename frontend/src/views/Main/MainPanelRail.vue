<script setup lang="ts">
import { computed } from "vue"
import { Button, Icon } from "@/components/universal"
import { useBrowserTabs } from "@/modules/browser"
import { useDroppable } from "@/modules/drag"
import { usePostFetchHelper } from "@/functions/fetch"
import { useHomepageState } from "@/services/main/homepage"
import { usePanelState } from "@/services/base/panel-state"
import { useMessageBox } from "@/modules/message-box"

const panel = usePanelState()
const { newTab } = useBrowserTabs()
const { data: homepageState, backgroundTasks, backgroundTaskErrors } = useHomepageState()
const message = useMessageBox()

const fetchUpdate = usePostFetchHelper({
    request: client => client.stagingPost.update,
    handleErrorInRequest(e) {
        if(e.code === "NOT_EXIST") {
            const [_, list] = e.info
            message.showOkMessage("error", "选择的项目不存在。", `不存在的项目: ${list.join(", ")}`)
        }else{
            return e
        }
    }
})

const { dragover: _, ...stagingDropEvents } = useDroppable("illusts", illusts => fetchUpdate({action: "ADD", images: illusts.map(i => i.id)}))

const importBadge = computed(() => {
    const count = homepageState.value?.importImageCount ?? 0
    const errors = homepageState.value?.importImageErrorCount ?? 0
    if(errors > 0) return {count: errors, danger: true}
    if(count > 0) return {count, danger: false}
    return null
})

const similarBadge = computed(() => homepageState.value?.findSimilarCount || null)
const stagingBadge = computed(() => homepageState.value?.stagingPostCount || null)
const tasksActive = computed(() => backgroundTasks.value?.some(task => task.currentValue < task.maxValue) ?? false)
const taskErrorBadge = computed(() => backgroundTaskErrors.value?.unreadCount || null)

const entityLabel = computed(() => panel.pageSupport.value.entity === "book" ? "画集" : "集合")
const entityIcon = computed(() => panel.pageSupport.value.entity === "book" ? "clone" : "images")

const isActive = (id: typeof panel.active.value) => panel.open.value && panel.active.value === id

const hasPagePanel = computed(() => panel.pageSupport.value.detail || panel.pageSupport.value.entity !== null)

const openTab = (routeName: string) => newTab({routeName})
</script>

<template>
    <div :class="$style.rail">
        <div v-if="hasPagePanel" :class="$style.group">
            <Button v-if="panel.pageSupport.value.entity" square :icon="entityIcon" :title="entityLabel"
                    :type="isActive('entity') ? 'secondary' : undefined" :mode="isActive('entity') ? 'light' : undefined"
                    @click="panel.togglePanel('entity')"/>
            <Button v-if="panel.pageSupport.value.detail" square icon="info" title="详情"
                    :type="isActive('detail') ? 'secondary' : undefined" :mode="isActive('detail') ? 'light' : undefined"
                    @click="panel.togglePanel('detail')"/>
        </div>

        <div :class="$style.group">
            <div :class="$style['badge-host']">
                <Button square icon="plus-square" title="导入"
                        :type="isActive('import') ? 'secondary' : undefined" :mode="isActive('import') ? 'light' : undefined"
                        @click="panel.togglePanel('import')"/>
                <span v-if="importBadge" :class="{[$style.badge]: true, [$style.danger]: importBadge.danger}">{{ importBadge.count }}</span>
            </div>
            <div :class="$style['badge-host']">
                <Button square icon="grin-squint" title="相似项"
                        :type="isActive('similar') ? 'secondary' : undefined" :mode="isActive('similar') ? 'light' : undefined"
                        @click="panel.togglePanel('similar')"/>
                <span v-if="similarBadge" :class="$style.badge">{{ similarBadge }}</span>
            </div>
            <div :class="$style['badge-host']" v-bind="stagingDropEvents">
                <Button square icon="clipboard" title="暂存区"
                        :type="isActive('staging') ? 'secondary' : undefined" :mode="isActive('staging') ? 'light' : undefined"
                        @click="panel.togglePanel('staging')"/>
                <span v-if="stagingBadge" :class="$style.badge">{{ stagingBadge }}</span>
            </div>
            <div :class="$style['badge-host']">
                <Button square title="后台任务"
                        :type="isActive('tasks') ? 'secondary' : undefined" :mode="isActive('tasks') ? 'light' : undefined"
                        @click="panel.togglePanel('tasks')">
                    <Icon icon="flask" :fade="tasksActive && !isActive('tasks')" :beat="tasksActive && !isActive('tasks')"/>
                </Button>
                <span v-if="taskErrorBadge" :class="{[$style.badge]: true, [$style.danger]: true}">{{ taskErrorBadge }}</span>
            </div>
        </div>

        <div :class="$style.spacer"/>

        <div :class="$style.group">
            <Button square icon="gear" title="设置" @click="openTab('Setting')"/>
            <Button square icon="circle-question-regular" title="向导" @click="openTab('Guide')"/>
            <Button square icon="note-sticky" title="便签" @click="openTab('Note')"/>
        </div>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.rail
    display: flex
    flex-direction: column
    align-items: center
    height: 100%
    padding: size.$spacing-1 0
    box-sizing: border-box

.group
    display: flex
    flex-direction: column
    align-items: center
    gap: size.$spacing-1
    & + .group
        margin-top: size.$spacing-3

.spacer
    flex: 1 1 auto

.badge-host
    position: relative

.badge
    position: absolute
    top: -2px
    right: -2px
    min-width: 14px
    height: 14px
    padding: 0 3px
    border-radius: size.$radius-size-round
    background-color: var(--color-primary)
    color: var(--color-text-inverted)
    font-size: 10px
    line-height: 14px
    text-align: center
    pointer-events: none
    &.danger
        background-color: var(--color-danger)
</style>
