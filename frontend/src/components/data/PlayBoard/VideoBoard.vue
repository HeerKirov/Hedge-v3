<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, toRef, watch } from "vue"
import { remoteIpcClient } from "@/functions/ipc-client"
import { useHttpClient } from "@/functions/app"
import { useInterceptedKey } from "@/modules/keyboard"
import { computedAsync } from "@/utils/reactivity"
import { usePlayControl, useVideoPositionMemory, useVolumeControl } from "./video"
import VideoControls from "./VideoControls.vue"

const props = withDefaults(defineProps<{
    src: string
    immersive: boolean
    clickToPause?: boolean
    dblclickToPlay?: boolean
}>(), {
    clickToPause: true,
    dblclickToPlay: true
})

const emit = defineEmits<{
    (e: "dblclick", event: MouseEvent): void
}>()

const videoRef = ref<HTMLMediaElement>()

const state = reactive({
    playing: true,
    volume: 1,
    muted: false,
    currentTime: 0,
    duration: NaN
})

const client = useHttpClient()

const originSrc = toRef(props, "src")

const src = computedAsync<string | undefined>(undefined, async () => {
    if(originSrc.value) {
        const matcher = originSrc.value.match(/archive:\/\/(.*)/)
        if(matcher && matcher) {
            const path = matcher[1]
            const r = await remoteIpcClient.local.checkAndLoadFile(path)
            if(r.ok && !r.data) {
                return client.static.assetsUrl(path)
            }
        }
    }
    return originSrc.value
})

const { playOrPause, fastForward, fastRewind, seek, pausedEvent, playingEvent, durationChangeEvent, timeUpdateEvent } = usePlayControl(videoRef, state)

const { updateVolume, updateMuted } = useVolumeControl(videoRef, state)

useVideoPositionMemory(videoRef, state, originSrc)

watch(videoRef, dom => {
    if(dom !== undefined) {
        state.playing = !dom.paused
        state.currentTime = dom.currentTime
        state.duration = dom.duration
        dom.volume = state.volume
        dom.muted = state.muted
    }
})

useInterceptedKey(props.immersive ? ["Space", "ArrowLeft", "ArrowRight"] : ["Meta+ArrowLeft", "Meta+ArrowRight"], e => {
    if(e.key === "Space") {
        playOrPause()
    }else if(e.key === "ArrowLeft") {
        fastRewind()
    }else if(e.key === "ArrowRight") {
        fastForward()
    }
})

let clickTimer: number | undefined

const clearClickTimer = () => {
    if(clickTimer !== undefined) {
        window.clearTimeout(clickTimer)
        clickTimer = undefined
    }
}

const onClick = () => {
    if(!props.clickToPause) return
    clearClickTimer()
    clickTimer = window.setTimeout(() => {
        clickTimer = undefined
        playOrPause()
    }, 280)
}

const onDblclick = (event: MouseEvent) => {
    clearClickTimer()
    if(props.dblclickToPlay) playOrPause()
    emit("dblclick", event)
}

onBeforeUnmount(clearClickTimer)

</script>

<template>
    <div :class="$style.view">
        <video ref="videoRef" key="video" loop autoplay :src="src"
               @click="onClick" @dblclick="onDblclick" @pause="pausedEvent" @playing="playingEvent"
               @durationchange="durationChangeEvent" @timeupdate="timeUpdateEvent"/>
        <VideoControls :volume="state.volume" :muted="state.muted" :current-time="state.currentTime" :duration="state.duration" :playing="state.playing"
                       @play-or-pause="playOrPause" @seek="seek" @update:volume="updateVolume" @update:muted="updateMuted"/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/color"

.view
    position: relative
    width: 100%
    height: 100%
    background-color: color.$black
    
    > video
        width: 100%
        height: 100%
</style>
