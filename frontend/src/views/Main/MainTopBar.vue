<script setup lang="ts">
import { Button } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { BrowserTabBar } from "@/components-module/common"
import { MenuItem } from "@/modules/popup-menu"
import { useActivateTabRoute } from "@/modules/browser"
import { useDarwinWindowed } from "@/functions/app"

const { hasHistories, hasForwards, getHistories, getForwards, routeBack, routeForward, routeHistoryTo } = useActivateTabRoute()

const hasDarwinBorder = useDarwinWindowed()

const historyContextMenu = () => getHistories().map(i => (<MenuItem<undefined>>{type: "normal", label: i.title, click: () => routeHistoryTo("back", i.i, i.j) }))

const forwardContextMenu = () => getForwards().map(i => (<MenuItem<undefined>>{type: "normal", label: i.title, click: () => routeHistoryTo("forward", i.i, i.j) }))
</script>

<template>
    <div :class="$style['tab-bar']">
        <div :class="$style.nav">
            <ElementPopupMenu position="bottom" :items="historyContextMenu" v-slot="{ popup, setEl }">
                <Button :ref="setEl" :class="{'no-app-region': true, 'opacity-50': !hasHistories}" square icon="arrow-left" :disabled="!hasHistories" @click="routeBack" @contextmenu="popup"/>
            </ElementPopupMenu>
            <ElementPopupMenu position="bottom" :items="forwardContextMenu" v-slot="{ popup, setEl }">
                <Button :ref="setEl" :class="{'no-app-region': true, 'opacity-50': !hasForwards}" square icon="arrow-right" :disabled="!hasForwards" @click="routeForward" @contextmenu="popup"/>
            </ElementPopupMenu>
        </div>
        <BrowserTabBar/>
        <div id="top-bar" :class="[{[$style['darwin-border-area']]: hasDarwinBorder}, $style['extra-area']]"/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.tab-bar
    position: relative
    display: flex
    flex-wrap: nowrap
    align-items: center
    height: 100%

    > .nav
        display: flex
        flex: 0 0 auto
        gap: size.$spacing-1
        margin-left: size.$spacing-2
        margin-right: size.$spacing-1
        -webkit-app-region: none

    > .extra-area
        flex: 1 0 auto
        display: flex
        flex-wrap: nowrap
        justify-content: flex-end
        // 顶栏控件由 BrowserTeleport 宿主包一层，豁免打在宿主盒子上。
        > *
            -webkit-app-region: none
        &.darwin-border-area > * > button:last-child
            border-top-right-radius: size.$radius-size-darwin
</style>
