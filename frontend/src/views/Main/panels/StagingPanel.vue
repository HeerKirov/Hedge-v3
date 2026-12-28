<script setup lang="ts">
import { nextTick } from "vue"
import { BottomLayout } from "@/components/layout"
import { Separator, Button } from "@/components/universal"
import { StagingPostDataset } from "@/components-module/data"
import { DataRouter } from "@/components-business/top-bar"
import { useDataContext } from "@/components-module/common/StagingPostComponent/context"
import { usePanelState } from "@/services/base/panel-state"

const { listview: { listview, paginationData: { data, state, setState, navigateTo } }, isBrowserEnv, clear, openDetailView } = useDataContext()
const panel = usePanelState()

const openStaging = async () => {
    openDetailView()
    await nextTick()
    panel.restorePagePanel()
}
</script>

<template>
    <BottomLayout>
        <template #top>
            <div :class="$style.header">
                <span class="is-font-size-large">暂存区</span>
                <div :class="$style.actions">
                    <DataRouter v-if="state && state.total > 0" :state="state" @navigate="navigateTo"/>
                    <Button square icon="trash" type="danger" title="清空" :disabled="!state?.total" @click="clear"/>
                    <Button v-if="isBrowserEnv" icon="maximize" :disabled="!state" @click="openStaging">详细</Button>
                </div>
            </div>
            <Separator direction="horizontal" :spacing="0"/>
        </template>

        <div v-if="state && state.total <= 0" class="panel-empty secondary-text">
            <span>暂存区为空</span>
        </div>
        <StagingPostDataset v-else view-mode="grid" fit-type="cover" :column-num="3" draggable
                            :data="data" :state="state" :query-instance="listview.proxy" @update:state="setState" @navigate="navigateTo"/>
    </BottomLayout>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.header
    padding: size.$spacing-1 size.$spacing-2
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-1
    min-width: 0

.actions
    display: flex
    align-items: center
    gap: size.$spacing-1
    flex: 0 0 auto
</style>
