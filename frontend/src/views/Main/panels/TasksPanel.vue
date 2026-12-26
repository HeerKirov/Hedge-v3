<script setup lang="ts">
import { BottomLayout, MiddleLayout } from "@/components/layout"
import { Separator } from "@/components/universal"
import { BackgroundTaskType } from "@/functions/http-client/api/homepage"
import { useHomepageState } from "@/services/main/homepage"

const { backgroundTasks } = useHomepageState()

const TASK_NAMES: Record<BackgroundTaskType, string> = {
    "FILE_ARCHIVE": "文件归档",
    "FILE_GENERATE": "文件图像生成",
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

        <div v-if="!backgroundTasks?.length" class="has-text-centered secondary-text mt-4">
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
@use "@/styles/base/color"

.task
    margin: size.$spacing-half size.$spacing-1
    padding: size.$spacing-1 size.$spacing-1 size.$spacing-half size.$spacing-1

.title
    padding: 0 size.$spacing-1

.progress
    width: 100%
    height: 8px
    border: 1px solid color.$light-mode-border-color
    border-radius: size.$radius-size-round
    vertical-align: 0
    @media (prefers-color-scheme: dark)
        border-color: color.$dark-mode-border-color
</style>
