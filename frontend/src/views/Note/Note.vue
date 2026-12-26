<script setup lang="ts">
import { LazyLoad } from "@/components/logical"
import { BrowserTeleport } from "@/components/logical"
import { Button } from "@/components/universal"
import { installNoteContext } from "@/services/main/note"
import { isBrowserEnvironment } from "@/modules/browser"
import { windowManager } from "@/modules/window"
import NoteList from "./NoteList.vue"
import NoteDetail from "./NoteDetail.vue"

const { paneState } = installNoteContext()
const inBrowser = isBrowserEnvironment()
</script>

<template>
    <BrowserTeleport v-if="inBrowser" to="top-bar">
        <Button class="flex-item no-grow-shrink" square icon="up-right-from-square" title="在独立窗口打开" @click="windowManager.openNote"/>
    </BrowserTeleport>
    <div :class="inBrowser ? $style.tab : $style.window">
        <LazyLoad :visible="paneState.mode.value === 'close'" v-slot="{ visible }">
            <NoteList v-show="visible" :embedded="inBrowser"/>
        </LazyLoad>
        <NoteDetail v-if="paneState.mode.value === 'create' || paneState.mode.value === 'detail'" :embedded="inBrowser"/>
    </div>
</template>

<style module lang="sass">
.tab
    position: relative
    width: 100%
    height: 100%

.window
    position: relative
    width: 100%
    height: 100%
</style>
