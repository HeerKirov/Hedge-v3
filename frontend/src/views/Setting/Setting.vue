<script setup lang="ts">
import { computed, ref } from "vue"
import { Menu, MenuItem, MenuScope } from "@/components/interaction"
import { Container } from "@/components/layout"
import AppGeneral from "./AppGeneral/AppGeneral.vue"
import AppStorage from "./AppStorage/AppStorage.vue"
import DBMeta from "./DBMeta/DBMeta.vue"
import DBQuery from "./DBQuery/DBQuery.vue"
import DBImport from "./DBImport/DBImport.vue"
import DBFindSimilar from "./DBFindSimilar/DBFindSimilar.vue"
import DimSource from "./DimSource/Source.vue"
import AdvancedServer from "./AdvancedServer/AdvancedServer.vue"
import AdvancedChannel from "./AdvancedChannel/AdvancedChannel.vue"

const selected = ref("SettingAppGeneral")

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

const current = computed(() => pages[selected.value as keyof typeof pages] ?? AppGeneral)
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
        <Container :class="$style.content">
            <component :is="current"/>
        </Container>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"
@use "@/styles/base/color"

.root
    display: flex
    width: 100%
    height: 100%

.nav
    width: 200px
    flex: 0 0 auto
    overflow-y: auto
    padding: size.$spacing-2
    border-right: solid 1px color.$light-mode-border-color
    background-color: color.$light-mode-block-color
    @media (prefers-color-scheme: dark)
        border-right-color: color.$dark-mode-border-color
        background-color: color.$dark-mode-block-color

.content
    flex: 1 1 auto
    min-width: 0
    height: 100%
    overflow: auto
    padding-top: size.$spacing-4
    position: relative
</style>
