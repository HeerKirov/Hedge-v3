<script setup lang="ts">
import { ElementPopupMenu } from "@/components/interaction"
import { Button } from "@/components/universal"
import { MenuItem, useDynamicPopupMenu, usePopupMenu } from "@/modules/popup-menu"
import { Tab, useActivateTabRoute, useBrowserTabs, useClosedTabs } from "@/modules/browser"
import { useFetchReactive } from "@/functions/fetch"
import { useHomepageState } from "@/services/main/homepage"
import { useNavigationRecords } from "@/services/base/side-nav-records"
import { installDraggingContext } from "./context"
import TabButton from "./TabButton.vue"

const { tabs, newTab, activeTab, moveTab, closeTab, duplicateTab } = useBrowserTabs()

const { tabs: closedTabs, resume } = useClosedTabs()

const router = useActivateTabRoute()
const navigationRecords = useNavigationRecords()
const { data: homepageState } = useHomepageState()
const { data: pins } = useFetchReactive({
    get: client => client.folder.pin.list,
    eventFilter: "entity/folder/pin/changed"
})

const menu = useDynamicPopupMenu<Tab>(tab => [
    {type: "normal", label: "将标签页前移", enabled: tab.index > 0, click: tab => moveTab({index: tab.index, toIndex: tab.index - 1})},
    {type: "normal", label: "将标签页后移", enabled: tab.index < tabs.value.length - 1, click: tab => moveTab({index: tab.index, toIndex: tab.index + 1})},
    {type: "separator"},
    {type: "normal", label: "复制标签页", click: tab => duplicateTab({index: tab.index})},
    {type: "separator"},
    {type: "normal", label: "关闭标签页", click: tab => closeTab({index: tab.index})}
])

const closedTabMenu = () => <MenuItem<undefined>[]>[
    {type: "normal", label: "重新打开关闭的标签页", enabled: false},
    {type: "separator"},
    ...closedTabs().map((item, index) => ({type: "normal", label: item, click: () => resume(index) }))
]

const jumpMenu = usePopupMenu(() => buildJumpMenu())

installDraggingContext({activeTab, moveTab})

function recordsOf(routeName: string) {
    return navigationRecords.records[routeName] ?? []
}

function go(routeName: string, path?: unknown) {
    router.routePush(path !== undefined ? {routeName, path} : {routeName})
}

function historyItems(routeName: string): MenuItem<undefined>[] {
    return recordsOf(routeName).map(record => ({
        type: "normal" as const,
        label: record.label,
        click: () => go(routeName, record.path)
    }))
}

function pageItem(label: string, routeName: string, extras: MenuItem<undefined>[] = []): MenuItem<undefined> {
    if(extras.length <= 0) {
        return {type: "normal", label, click: () => go(routeName)}
    }
    return {
        type: "submenu",
        label,
        submenu: [
            {type: "normal", label: `打开${label}`, click: () => go(routeName)},
            {type: "separator"},
            ...extras
        ]
    }
}

function folderMenu(): MenuItem<undefined> {
    const pinned = pins.value ?? []
    const pinnedIds = new Set(pinned.map(pin => pin.id.toString()))
    const recent = recordsOf("FolderDetail").filter(record => !pinnedIds.has(record.id) && !pinnedIds.has(String(record.path)))
    const submenu: MenuItem<undefined>[] = [
        {type: "normal", label: "所有目录", click: () => go("Folder")}
    ]
    if(pinned.length > 0) {
        submenu.push({type: "separator"}, ...pinned.map(pin => ({
            type: "normal" as const,
            label: pin.address.join("/"),
            click: () => go("FolderDetail", pin.id)
        })))
    }
    if(recent.length > 0) {
        submenu.push({type: "separator"}, ...recent.map(record => ({
            type: "normal" as const,
            label: record.label,
            click: () => go("FolderDetail", record.path)
        })))
    }
    return {type: "submenu", label: "目录", submenu}
}

function buildJumpMenu(): MenuItem<undefined>[] {
    const today = homepageState.value?.today
    const partitionExtras: MenuItem<undefined>[] = [
        ...(today ? [{type: "normal" as const, label: "今天", click: () => go("PartitionDetail", today)}] : []),
        ...historyItems("PartitionDetail")
    ]

    return [
        {type: "normal", label: "主页", click: () => go("Home")},
        {type: "separator"},
        {type: "normal", label: "图库", click: () => go("Illust")},
        pageItem("分区", "Partition", partitionExtras),
        pageItem("画集", "Book", historyItems("BookDetail")),
        folderMenu(),
        {type: "separator"},
        pageItem("作者", "Author", historyItems("AuthorDetail")),
        pageItem("主题", "Topic", historyItems("TopicDetail")),
        {type: "normal", label: "标签", click: () => go("Tag")},
        {type: "normal", label: "来源数据", click: () => go("SourceData")},
        {type: "separator"},
        {type: "normal", label: "导入", click: () => go("Import")},
        {type: "normal", label: "相似项", click: () => go("FindSimilar")},
        {type: "normal", label: "已删除", click: () => go("Trash")}
    ]
}

const onJump = (_tab: Tab, el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    jumpMenu.popup(undefined, {x: Math.floor(rect.left), y: Math.floor(rect.bottom)})
}

</script>

<template>
    <transition-group tag="div" :class="$style['tab-list']"
                      :enter-from-class="$style['transition-enter-from']"
                      :leave-to-class="$style['transition-leave-to']"
                      :enter-active-class="$style['transition-enter-active']"
                      :leave-active-class="$style['transition-leave-active']"
                      :move-class="$style['transition-list-move']">
        <template v-for="tab in tabs" :key="tab.id">
            <TabButton :tab @active="activeTab" @jump="onJump" @close="closeTab" @contextmenu="menu.popup"/>
        </template>
    </transition-group>
    <ElementPopupMenu :items="closedTabMenu" position="bottom" v-slot="{ popup, setEl }">
        <Button :ref="setEl" :class="[$style['new-tab-button'], 'no-app-region']" size="small" square icon="plus" @click="newTab()" @contextmenu="popup"/>
    </ElementPopupMenu>
</template>

<style module lang="sass">
.tab-list
    display: flex
    align-items: center
    gap: 4px
    min-width: 0
    flex: 0 1 auto

.new-tab-button
    flex: 0 0 auto
    align-self: center
    margin-left: 4px

.transition-enter-from
    transform: translateY(-30px)

.transition-enter-from,
.transition-leave-to
    opacity: 0

.transition-enter-active,
.transition-leave-active,
.transition-list-move
    transition: all 0.3s ease

.transition-leave-active
    position: absolute
</style>