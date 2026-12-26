<script setup lang="ts">
import { LazyLoad } from "@/components/logical"
import { BrowserTeleport } from "@/components/logical"
import { Container } from "@/components/layout"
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
    <Container v-if="inBrowser" :class="$style.browser">
        <div :class="$style.page">
            <LazyLoad :visible="paneState.mode.value === 'close'" v-slot="{ visible }">
                <NoteList v-show="visible" :embedded="inBrowser"/>
            </LazyLoad>
            <NoteDetail v-if="paneState.mode.value === 'create' || paneState.mode.value === 'detail'" :embedded="inBrowser"/>
        </div>
    </Container>
    <div v-else :class="$style.window">
        <LazyLoad :visible="paneState.mode.value === 'close'" v-slot="{ visible }">
            <NoteList v-show="visible" :embedded="inBrowser"/>
        </LazyLoad>
        <NoteDetail v-if="paneState.mode.value === 'create' || paneState.mode.value === 'detail'" :embedded="inBrowser"/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.browser
    padding-top: size.$spacing-4
    padding-bottom: size.$spacing-4

    > div
        height: 100%
        display: flex
        flex-direction: column

.page
    position: relative
    width: 100%
    height: 100%
    min-height: 0

.window
    position: relative
    width: 100%
    height: 100%
</style>
