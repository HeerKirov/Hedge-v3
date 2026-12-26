<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue"
import { Block, Button, Icon } from "@/components/universal"
import { ElementPopupCallout } from "@/components/interaction"
import { openLocalFile } from "@/modules/others"
import { FileWatcherStatus } from "@/functions/ipc-client"
import { onOutsideClick } from "@/utils/sensors"

const props = defineProps<{
    paths: string[]
    statisticCount: number
    errors: FileWatcherStatus["errors"]
    compact?: boolean
}>()

defineEmits<{
    (e: "stop"): void
}>()

const REASON_TEXT = {
    "NO_USEFUL_PATH": "没有可用的监听路径。请设置路径。",
    "PATH_NOT_EXIST": "目录不存在。",
    "PATH_IS_NOT_DIRECTORY": "路径并非可访问的目录。",
    "PATH_WATCH_FAILED": "发生错误，目录监听失败。"
}

const compactVisible = ref(false)
const compactRoot = ref<HTMLElement>()
const compactPopup = ref<HTMLElement>()
const compactPopupStyle = ref<{top: string}>({top: "0px"})

const popupColor = computed(() => props.errors.length ? "danger" : "success")

const updateCompactPopupPosition = () => {
    const pane = document.getElementById("panel-pane")
    const root = compactRoot.value
    if(pane === null || root === undefined) return
    const paneRect = pane.getBoundingClientRect()
    const rootRect = root.getBoundingClientRect()
    compactPopupStyle.value = {top: `${rootRect.bottom - paneRect.top}px`}
}

const toggleCompact = async () => {
    compactVisible.value = !compactVisible.value
    if(compactVisible.value) {
        await nextTick()
        updateCompactPopupPosition()
    }
}

onOutsideClick([compactRoot, compactPopup], () => {
    compactVisible.value = false
})

watch(() => props.compact, () => {
    compactVisible.value = false
})

</script>

<template>
    <ElementPopupCallout v-if="!compact" :popup-block-color="popupColor">
        <template #default="{ click }">
            <Button class="is-line-height-std" :type="errors.length ? 'danger' : 'success'" icon="ear-listen" :title="errors.length ? `自动导入错误: ${errors.length}` : `已收集: ${statisticCount}`" @click="click">
                <template v-if="errors.length">
                    <Icon class="mx-1" icon="exclamation-triangle"/>{{errors.length}}
                </template>
                <template v-else>
                    已收集: {{statisticCount}}
                </template>
            </Button>
        </template>

        <template #popup>
            <div :class="$style.popup">
                <div v-if="errors.length <= 0" class="has-text-success">
                    自动导入：监听中…
                    <div :class="$style.content">
                        <p v-for="p in paths" class="mt-1 no-wrap is-cursor-pointer is-hover-underline" @click="openLocalFile(p)">
                            <Icon class="mr-1" icon="folder"/>{{p}}
                        </p>
                    </div>
                </div>
                <div v-else :class="$style.content">
                    <p v-for="error in errors" class="mt-1 has-text-danger no-wrap">
                        <Icon class="mr-1" icon="exclamation-triangle"/>
                        {{error.error === "NO_USEFUL_PATH" ? REASON_TEXT[error.error] : `[${error.path}]: ${REASON_TEXT[error.error]}`}}
                    </p>
                </div>
                <div class="mt-4">
                    <a class="is-font-size-small" @click="$emit('stop')"><Icon class="mr-1" icon="stop"/>停止自动导入</a>
                </div>
            </div>
        </template>
    </ElementPopupCallout>

    <div v-else ref="compactRoot" :class="$style['compact-root']">
        <Button class="is-line-height-std" :type="errors.length ? 'danger' : 'success'" icon="ear-listen" :title="errors.length ? `自动导入错误: ${errors.length}` : `已收集: ${statisticCount}`" @click="toggleCompact">
            <template v-if="errors.length">{{errors.length}}</template>
            <template v-else>{{statisticCount}}</template>
        </Button>
        <Teleport to="#panel-pane">
            <Block v-if="compactVisible" ref="compactPopup" :class="$style['compact-popup']" :style="compactPopupStyle" :color="popupColor">
                <div v-if="errors.length <= 0" class="has-text-success">
                    自动导入：监听中…
                    <div :class="$style.content">
                        <p v-for="p in paths" :class="[$style.path, 'mt-1', 'is-cursor-pointer', 'is-hover-underline']" @click="openLocalFile(p)">
                            <Icon class="mr-1" icon="folder"/>{{p}}
                        </p>
                    </div>
                </div>
                <div v-else :class="$style.content">
                    <p v-for="error in errors" :class="[$style.path, 'mt-1', 'has-text-danger']">
                        <Icon class="mr-1" icon="exclamation-triangle"/>
                        {{error.error === "NO_USEFUL_PATH" ? REASON_TEXT[error.error] : `[${error.path}]: ${REASON_TEXT[error.error]}`}}
                    </p>
                </div>
                <div class="mt-4">
                    <a class="is-font-size-small" @click="$emit('stop')"><Icon class="mr-1" icon="stop"/>停止自动导入</a>
                </div>
            </Block>
        </Teleport>
    </div>
</template>

<style module lang="sass">
.popup
    width: 15rem
    padding: 0.75rem

.compact-root
    display: inline-block
    position: relative

.compact-popup
    position: absolute
    left: 0
    right: 0
    z-index: 2
    padding: 0.75rem
    box-sizing: border-box

.content
    overflow-x: auto
    &::-webkit-scrollbar
        display: none

.path
    word-break: break-all
</style>
