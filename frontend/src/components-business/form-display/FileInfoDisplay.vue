<script setup lang="ts">
import { computed } from "vue"
import { Icon } from "@/components/universal"
import { PlayType } from "@/functions/http-client/api/all"
import { numbers } from "@/utils/primitives"

const props = defineProps<{
    extension?: string
    playType?: PlayType
    fileSize?: number
    resolutionWidth?: number
    resolutionHeight?: number
    videoDuration?: number
    mode?: "block" | "inline" | "simple"
}>()

const PLAY_TYPE_TITLES: Record<PlayType, string> = {
    "STATIC": "图像",
    "DYNAMIC": "动态图像",
    "VIDEO": "视频"
}

const fileInfo = computed(() => {
    if(props.extension === undefined || props.playType === undefined) return null
    const formatName = props.extension.toUpperCase() === "JPG" ? "JPEG" : props.extension.toUpperCase()
    return {
        name: formatName + PLAY_TYPE_TITLES[props.playType],
        icon: props.playType === "VIDEO" ? "video" : "image"
    }
})

const durationText = computed(() => props.playType === "VIDEO" && props.videoDuration ? numbers.toHourTimesDisplay(props.videoDuration) : null)

</script>

<template>
    <span v-if="mode === 'simple'">
        <template v-if="fileInfo" class="no-wrap">
            <Icon :icon="fileInfo.icon"/>
            {{fileInfo.name}}
        </template>
    </span>
    <span v-else-if="mode === 'inline'">
        <span v-if="fileInfo" class="no-wrap">
            <Icon :icon="fileInfo.icon"/>
            {{fileInfo.name}}
            <span v-if="durationText" class="has-text-secondary">[{{durationText}}]</span>
        </span>
        <span v-if="resolutionWidth !== undefined || resolutionHeight !== undefined || fileSize !== undefined" class="ml-2 no-wrap">
            <template v-if="resolutionWidth !== undefined || resolutionHeight !== undefined">
                <Icon class="mr-1" icon="bullseye"/>
                {{resolutionWidth}} x {{resolutionHeight}}
            </template>
            <span v-if="fileSize !== undefined" class="has-text-secondary">({{numbers.toBytesDisplay(fileSize)}})</span>
        </span>
    </span>
    
    <div v-else>
        <p v-if="fileInfo">
            <Icon class="mr-1" :icon="fileInfo.icon"/>
            {{fileInfo.name}}
            <span v-if="durationText" class="has-text-secondary">[{{durationText}}]</span>
        </p>
        <p v-if="resolutionWidth !== undefined || resolutionHeight !== undefined || fileSize !== undefined" class="mt-1">
            <template v-if="resolutionWidth !== undefined || resolutionHeight !== undefined">
                <Icon class="mr-1" icon="bullseye"/>
                {{resolutionWidth}} x {{resolutionHeight}}
            </template>
            <span v-if="fileSize !== undefined" class="has-text-secondary ml-1">({{numbers.toBytesDisplay(fileSize)}})</span>
        </p>
    </div>
</template>

<style module lang="sass">

</style>
