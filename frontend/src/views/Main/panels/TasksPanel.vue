<script setup lang="ts">
import { onBeforeUnmount, watch } from "vue"
import { BottomLayout, MiddleLayout } from "@/components/layout"
import { Separator } from "@/components/universal"
import { usePostFetchHelper } from "@/functions/fetch"
import { BackgroundTaskType } from "@/functions/http-client/api/homepage"
import { useHomepageState } from "@/services/main/homepage"
import { usePanelState } from "@/services/base/panel-state"

const { backgroundTasks } = useHomepageState()
const panel = usePanelState()
const fetchCleanCompleted = usePostFetchHelper(client => client.homepage.cleanCompletedBackgroundTasks)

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
</script>

<template>
    <BottomLayout>
        <template #top>
            <MiddleLayout class="px-1 mt-1 mb-1 is-element-height-std">
                <template #left>
                    <span class="is-font-size-large ml-2">进行中的任务</span>
                </template>
            </MiddleLayout>
            <Separator direction="horizontal" :spacing="0"/>
        </template>

        <div v-if="!backgroundTasks?.length" class="panel-empty secondary-text">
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
</style>
