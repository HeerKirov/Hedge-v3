<script setup lang="ts">
import { usePanelState } from "@/services/base/panel-state"
import ImportPanel from "./panels/ImportPanel.vue"
import SimilarPanel from "./panels/SimilarPanel.vue"
import StagingPanel from "./panels/StagingPanel.vue"
import TasksPanel from "./panels/TasksPanel.vue"

const panel = usePanelState()
</script>

<template>
    <div :class="$style.pane">
        <div id="panel" :class="{[$style.host]: true, [$style.inactive]: panel.active.value !== 'detail'}"/>
        <div id="entity-panel" :class="{[$style.host]: true, [$style.inactive]: panel.active.value !== 'entity'}"/>
        <ImportPanel v-if="panel.active.value === 'import'"/>
        <SimilarPanel v-else-if="panel.active.value === 'similar'"/>
        <StagingPanel v-else-if="panel.active.value === 'staging'"/>
        <TasksPanel v-else-if="panel.active.value === 'tasks'"/>
    </div>
</template>

<style module lang="sass">
.pane
    position: relative
    width: 100%
    height: 100%

.host
    position: absolute
    inset: 0

    &.inactive
        visibility: hidden
        pointer-events: none
</style>
