<script setup lang="ts">
import { computed, watch } from "vue"
import { TopBarLayout, PanelLayout } from "@/components/layout"
import { useStackedView } from "@/components-module/stackedview"
import { useActivateTabRoute, useBrowserTabStacks } from "@/modules/browser"
import { installNavigationRecords } from "@/services/base/side-nav-records"
import { getPagePanelSupport, usePanelState } from "@/services/base/panel-state"
import { useFetchReactive } from "@/functions/fetch"
import MainTopBar from "./MainTopBar.vue"
import MainTab from "./MainTab.vue"
import MainPanel from "./MainPanel.vue"
import MainPanelRail from "./MainPanelRail.vue"

const { tabStacks, activeIndex } = useBrowserTabStacks()

const stackedView = useStackedView()

const stackExists = computed(() => stackedView.current.value !== null)

const navigationRecords = installNavigationRecords()
const { data: pins } = useFetchReactive({
    get: client => client.folder.pin.list,
    eventFilter: "entity/folder/pin/changed"
})
watch(pins, pins => navigationRecords.excludes["FolderDetail"] = pins?.map(i => i.id.toString()) ?? [])

const panel = usePanelState()
const route = useActivateTabRoute()

watch(() => route.route.value, current => {
    panel.setPageSupport(getPagePanelSupport(current.routeName, current.params))
}, {immediate: true, deep: true})
</script>

<template>
    <div :class="{'is-full-view': true, [$style.hidden]: stackExists}">
        <TopBarLayout>
            <template #top-bar>
                <MainTopBar/>
            </template>

            <PanelLayout>
                <MainTab v-for="(view, index) in tabStacks" :key="view.id" :view="view" :active="activeIndex === index"/>

                <template #pane>
                    <MainPanel/>
                </template>
                <template #rail>
                    <MainPanelRail/>
                </template>
            </PanelLayout>
        </TopBarLayout>
    </div>
</template>

<style module lang="sass">
.hidden
    visibility: hidden
    transition: visibility 0.15s
</style>
