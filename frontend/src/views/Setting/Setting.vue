<script setup lang="ts">
import { computed } from "vue"
import { Menu, MenuItem, MenuScope } from "@/components/interaction"
import { useDocumentTitle, useParam, useTabRoute } from "@/modules/browser"
import AppGeneral from "./AppGeneral/AppGeneral.vue"
import AppStorage from "./AppStorage/AppStorage.vue"
import DBMeta from "./DBMeta/DBMeta.vue"
import DBQuery from "./DBQuery/DBQuery.vue"
import DBImport from "./DBImport/DBImport.vue"
import DBFindSimilar from "./DBFindSimilar/DBFindSimilar.vue"
import DimSource from "./DimSource/Source.vue"
import AdvancedServer from "./AdvancedServer/AdvancedServer.vue"
import AdvancedChannel from "./AdvancedChannel/AdvancedChannel.vue"

const pages = {
    SettingAppGeneral: AppGeneral,
    SettingAppStorage: AppStorage,
    SettingDBMeta: DBMeta,
    SettingDBQuery: DBQuery,
    SettingDBImport: DBImport,
    SettingDBFindSimilar: DBFindSimilar,
    SettingDimSource: DimSource,
    SettingAdvancedServer: AdvancedServer,
    SettingAdvancedChannel: AdvancedChannel,
} as const

const pageLabels: Record<keyof typeof pages, string> = {
    SettingAppGeneral: "通用",
    SettingAppStorage: "存储",
    SettingDBMeta: "元数据",
    SettingDBQuery: "查询",
    SettingDBImport: "导入",
    SettingDBFindSimilar: "相似项查找",
    SettingDimSource: "来源站点",
    SettingAdvancedServer: "核心服务",
    SettingAdvancedChannel: "频道",
}

const { route, routePush } = useTabRoute()
const page = useParam<keyof typeof pages>("page", "SettingAppGeneral")

const selected = computed({
    get: () => pages[page.value] !== undefined ? page.value : "SettingAppGeneral",
    set: value => {
        if(value !== undefined && pages[value] !== undefined && value !== selected.value) {
            routePush({routeName: route.value.routeName, path: route.value.path, params: {page: value}})
        }
    }
})

const current = computed(() => pages[selected.value] ?? AppGeneral)

const layout = computed(() => {
    if(selected.value === "SettingAppStorage") return "storage"
    if(selected.value === "SettingDimSource" || selected.value === "SettingDBImport" || selected.value === "SettingAdvancedChannel") return "wide"
    return "form"
})

const title = computed(() => {
    if(selected.value === "SettingAppStorage") {
        const storageView = route.value.params.storageView
        const block = route.value.params.block
        if(storageView === "block-detail" && typeof block === "string") return `区块 ${block}`
        if(storageView === "block-list" || storageView === "block-detail") return "文件管理"
    }
    return pageLabels[selected.value]
})

useDocumentTitle(title, {asSuffix: true})
</script>

<template>
    <div :class="$style.root">
        <div :class="$style.nav">
            <Menu v-model:selected="selected">
                <MenuScope id="app" label="应用程序">
                    <MenuItem id="SettingAppGeneral" label="通用" icon="cloud-sun"/>
                    <MenuItem id="SettingAppStorage" label="存储" icon="briefcase"/>
                </MenuScope>
                <MenuScope id="db" label="功能">
                    <MenuItem id="SettingDBMeta" label="元数据" icon="coffee"/>
                    <MenuItem id="SettingDBQuery" label="查询" icon="search"/>
                    <MenuItem id="SettingDBImport" label="导入" icon="plus-square"/>
                    <MenuItem id="SettingDBFindSimilar" label="相似项查找" icon="grin-squint"/>
                </MenuScope>
                <MenuScope id="dim" label="数据库">
                    <MenuItem id="SettingDimSource" label="来源站点" icon="file-invoice"/>
                </MenuScope>
                <MenuScope id="advanced" label="高级选项">
                    <MenuItem id="SettingAdvancedServer" label="核心服务" icon="server"/>
                    <MenuItem id="SettingAdvancedChannel" label="频道" icon="coins"/>
                </MenuScope>
            </Menu>
        </div>
        <div :class="$style.content">
            <div :class="layout === 'wide' ? $style.wide : layout === 'storage' ? $style.storage : $style.form">
                <component :is="current"/>
            </div>
        </div>
    </div>
</template>

<style lang="sass">
@use "./layout/setting.sass"
</style>

<style module lang="sass">
@use "@/styles/base/size"

.root
    display: flex
    width: 100%
    height: 100%

.nav
    width: 200px
    flex: 0 0 auto
    overflow-y: auto
    padding: size.$spacing-2
    background-color: var(--color-sidebar)
    box-shadow: inset calc(-1 * var(--hairline)) 0 0 var(--color-separator)
    --color-grouped: var(--color-block)

.content
    flex: 1 1 auto
    min-width: 0
    height: 100%
    overflow: auto
    position: relative
    padding: size.$spacing-6 size.$spacing-6 size.$spacing-8

.form
    width: 100%
    max-width: 720px
    margin: 0 auto

.wide
    width: 100%
    max-width: 1040px
    margin: 0 auto

.storage
    width: 100%
    max-width: 720px
    margin: 0 auto
    min-height: 100%
</style>
