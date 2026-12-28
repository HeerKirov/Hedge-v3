<script setup lang="ts">
import { computed } from "vue"
import { useTabRoute } from "@/modules/browser"
import { SettingPage } from "../layout"
import AppStorageSetting from "./AppStorageSetting.vue"
import AppStorageBlockList from "./AppStorageBlockList.vue"
import AppStorageFileList from "./AppStorageFileList.vue"

type StorageView = "setting" | "block-list" | "block-detail"

const { route, routePush } = useTabRoute()

const blockDetailName = computed(() => typeof route.value.params.block === "string" ? route.value.params.block : null)

const view = computed<StorageView>(() => {
    const storageView = route.value.params.storageView
    if(storageView === "block-detail" && blockDetailName.value !== null) return "block-detail"
    if(storageView === "block-list" || storageView === "block-detail") return "block-list"
    return "setting"
})

const navigateStorage = (storageView: StorageView, block: string | null = blockDetailName.value) => {
    const currentView = route.value.params.storageView ?? "setting"
    const currentBlock = typeof route.value.params.block === "string" ? route.value.params.block : null
    if(currentView === storageView && currentBlock === block) return

    const params: Record<string, any> = {...route.value.params, page: "SettingAppStorage", storageView}
    if(block !== null) params.block = block
    else delete params.block
    routePush({routeName: route.value.routeName, path: route.value.path, params})
}

const openBlockDetail = (block: string) => {
    navigateStorage("block-detail", block)
}

</script>

<template>
    <SettingPage v-if="view === 'setting'">
        <AppStorageSetting @open-file-manager="navigateStorage('block-list', null)"/>
    </SettingPage>
    <div v-else :class="$style.manager">
        <AppStorageBlockList v-if="view === 'block-list'" @open-block="openBlockDetail"/>
        <AppStorageFileList v-else-if="view === 'block-detail' && blockDetailName !== null" :key="blockDetailName" :block="blockDetailName"/>
    </div>
</template>

<style module lang="sass">
.manager
    position: absolute
    inset: 0
</style>
