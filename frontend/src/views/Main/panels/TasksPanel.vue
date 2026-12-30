<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue"
import { BottomLayout, MiddleLayout } from "@/components/layout"
import { Button, Separator } from "@/components/universal"
import { usePostFetchHelper } from "@/functions/fetch"
import { BackgroundTaskError, BackgroundTaskType } from "@/functions/http-client/api/homepage"
import { datetime } from "@/utils/datetime"
import { useHomepageState } from "@/services/main/homepage"
import { usePanelState } from "@/services/base/panel-state"

const { backgroundTasks, backgroundTaskErrors } = useHomepageState()
const panel = usePanelState()
const fetchCleanCompleted = usePostFetchHelper(client => client.homepage.cleanCompletedBackgroundTasks)
const fetchCleanErrors = usePostFetchHelper(client => client.homepage.cleanBackgroundTaskErrors)

const cleanCompleted = () => {
    //离开任务面板时，清理已完成的项
    if(backgroundTasks.value?.length) {
        backgroundTasks.value = backgroundTasks.value.filter(t => t.currentValue < t.maxValue)
        fetchCleanCompleted(undefined).finally()
    }
}

watch(() => panel.open.value, open => {
    if(!open) cleanCompleted()
})

onBeforeUnmount(cleanCompleted)

const TASK_NAMES: Record<BackgroundTaskType, string> = {
    "FILE_ARCHIVE": "文件归档",
    "FILE_GENERATE": "文件图像生成",
    "FILE_MAINTENANCE": "文件维护",
    "FIND_SIMILARITY": "查找相似项",
    "EXPORT_ILLUST_METADATA": "图库项目属性推导",
    "EXPORT_BOOK_METADATA": "画集属性推导",
    "EXPORT_ILLUST_BOOK_RELATION": "集合的画集关系推导",
    "EXPORT_ILLUST_FOLDER_RELATION": "集合的目录关系推导",
}

const errorGroups = computed(() => {
    const groups: {type: BackgroundTaskType, errors: BackgroundTaskError[]}[] = []
    for(const error of backgroundTaskErrors.value?.errors ?? []) {
        const group = groups.find(i => i.type === error.type)
        if(group) group.errors.push(error)
        else groups.push({type: error.type, errors: [error]})
    }
    return groups
})

const hasActiveTasks = computed(() => (backgroundTasks.value?.length ?? 0) > 0)
const hasErrors = computed(() => (backgroundTaskErrors.value?.totalCount ?? 0) > 0)

const formatTarget = (target: string) => {
    if(target === "storage") return "存储"
    if(target.startsWith("file:")) return `文件 ${target.substring(5)}`
    return target
}

const clearErrors = () => fetchCleanErrors(undefined)
</script>

<template>
    <BottomLayout>
        <template #top>
            <MiddleLayout class="px-1 mt-1 mb-1 is-element-height-std">
                <template #left>
                    <span class="is-font-size-large ml-2">进行中的任务</span>
                </template>
                <template #right>
                    <Button v-if="hasErrors" size="small" @click="clearErrors">清除错误</Button>
                </template>
            </MiddleLayout>
            <Separator direction="horizontal" :spacing="0"/>
        </template>

        <div v-if="!hasActiveTasks && !hasErrors" class="panel-empty secondary-text">
            <i>没有正在进行中的任务</i>
        </div>
        <template v-for="(task, i) in backgroundTasks" :key="task.type">
            <Separator v-if="i > 0" direction="horizontal" :spacing="1"/>
            <div :class="$style.task">
                <div :class="$style.title">
                    {{ TASK_NAMES[task.type] }}
                    <span class="float-right">{{ task.currentValue }}/{{ task.maxValue }}</span>
                </div>
                <progress :class="$style.progress" :value="task.currentValue" :max="task.maxValue"/>
            </div>
        </template>

        <template v-if="hasErrors">
            <Separator v-if="hasActiveTasks" direction="horizontal" :spacing="1"/>
            <div :class="$style['error-header']">
                错误 {{ backgroundTaskErrors?.totalCount }}
                <span v-if="(backgroundTaskErrors?.totalCount ?? 0) >= 100" class="secondary-text">仅保留最近 100 条</span>
            </div>
            <div v-for="group in errorGroups" :key="group.type" :class="$style['error-group']">
                <div :class="$style.title">{{ TASK_NAMES[group.type] }}</div>
                <div v-for="error in group.errors" :key="error.id" :class="$style.error">
                    <div>{{ formatTarget(error.target) }}：{{ error.message }}</div>
                    <div class="secondary-text">{{ datetime.toSimpleFormat(error.time) }}</div>
                </div>
            </div>
        </template>
    </BottomLayout>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.task
    margin: size.$spacing-half size.$spacing-1
    padding: size.$spacing-1 size.$spacing-1 size.$spacing-half size.$spacing-1

.title
    padding: 0 size.$spacing-1

.progress
    width: 100%
    height: 8px
    border: 1px solid var(--color-border)
    border-radius: size.$radius-size-round
    vertical-align: 0

.error-header
    margin: size.$spacing-half size.$spacing-1
    padding: size.$spacing-1
    display: flex
    justify-content: space-between
    gap: size.$spacing-1

.error-group
    margin: 0 size.$spacing-1 size.$spacing-1 size.$spacing-1

.error
    padding: size.$spacing-half size.$spacing-1
    font-size: size.$font-size-small
</style>
