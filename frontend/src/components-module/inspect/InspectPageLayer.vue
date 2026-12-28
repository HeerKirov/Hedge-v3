<script setup lang="ts">
import { computed, ref } from "vue"
import { useInspectContextNullable } from "./context"
import InspectMain from "./InspectMain.vue"
import InspectKeyboard from "./InspectKeyboard.vue"

const inspect = useInspectContextNullable()
const browseHost = ref<HTMLElement>()

const showDataset = computed(() => !inspect?.active.value || inspect.gridNavActive.value)
const teleportTo = computed(() => {
    if(inspect?.active.value && inspect.gridNavActive.value) return "#inspect-grid"
    return browseHost.value
})
</script>

<template>
    <div :class="$style.layer">
        <InspectMain v-if="inspect?.active.value"/>
        <div v-show="showDataset" ref="browseHost" :class="$style['browse-host']">
            <Teleport v-if="browseHost && teleportTo" defer :to="teleportTo">
                <slot/>
            </Teleport>
        </div>
        <InspectKeyboard v-if="inspect?.active.value"/>
    </div>
</template>

<style module lang="sass">
.layer
    position: relative
    width: 100%
    height: 100%

.browse-host
    width: 100%
    height: 100%
</style>
