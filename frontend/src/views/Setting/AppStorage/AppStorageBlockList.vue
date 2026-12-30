<script setup lang="ts">
import { Button } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { BrowserTeleport } from "@/components/logical"
import { StorageBlockDetailPane } from "@/components-module/common"
import { StorageBlockDataset } from "@/components-module/data"
import { BlockStorageSummary } from "@/functions/http-client/api/file-storage"
import { MenuItem, useDynamicPopupMenu } from "@/modules/popup-menu"
import { installBlockListContext, useFileMaintenance } from "@/services/main/file-storage"

const {
    listview: { listview, paginationData },
    selector: { selected, selectedIndex, lastSelected, update: updateSelect },
} = installBlockListContext()

const { regenerateThumbnails, convertFormats, chooseConvertTarget } = useFileMaintenance(() => listview.refresh())

const emit = defineEmits<{
    (e: "open-block", block: string): void
}>()

const selectedBlockNames = () => selected.value.map(key => key.toString(16))

const regenerateSelected = async () => {
    const blocks = selectedBlockNames()
    if(blocks.length <= 0) return
    if(blocks.length === 1) {
        await regenerateThumbnails({block: blocks[0]}, `区块 ${blocks[0]}`)
        return
    }
    if(!await regenerateThumbnails({block: blocks[0]}, `选中的 ${blocks.length} 个区块`)) return
    for(const block of blocks.slice(1)) {
        await regenerateThumbnails({block}, `区块 ${block}`, false)
    }
}

const convertSelected = async () => {
    const blocks = selectedBlockNames()
    if(blocks.length <= 0) return
    if(blocks.length === 1) {
        await convertFormats({block: blocks[0]}, `区块 ${blocks[0]}`)
        return
    }
    const target = await chooseConvertTarget(`选中的 ${blocks.length} 个区块`)
    if(target == null) return
    for(const block of blocks) {
        await convertFormats({block}, `区块 ${block}`, target)
    }
}

const openBlock = (blockId: number) => {
    const index = listview.proxy.sync.findByKey(blockId)
    if(index !== undefined) {
        const block = listview.proxy.sync.retrieve(index)!
        emit("open-block", block.name)
    }
}

const ellipsisMenuItems = () => <MenuItem<undefined>[]>[
    {type: "normal", label: "重新生成选中区块缩略图", enabled: selected.value.length > 0, click: regenerateSelected},
    {type: "normal", label: "转换选中区块格式", enabled: selected.value.length > 0, click: convertSelected},
]

const menu = useDynamicPopupMenu<BlockStorageSummary>(() => [
    {type: "normal", label: "重新生成选中区块缩略图", enabled: selected.value.length > 0, click: regenerateSelected},
    {type: "normal", label: "转换选中区块格式", enabled: selected.value.length > 0, click: convertSelected},
])
</script>

<template>
    <BrowserTeleport to="top-bar">
        <ElementPopupMenu :items="ellipsisMenuItems" position="bottom" v-slot="{ popup, setEl }">
            <Button class="flex-item no-grow-shrink" :ref="setEl" square icon="ellipsis-v" @click="popup"/>
        </ElementPopupMenu>
    </BrowserTeleport>
    <BrowserTeleport to="panel">
        <StorageBlockDetailPane @open-block="$emit('open-block', $event)"/>
    </BrowserTeleport>
    <div :class="$style.root">
        <StorageBlockDataset :data="paginationData.data.value" :state="paginationData.state.value" :query-instance="listview.proxy"
                            :selected="selected" :selected-index="selectedIndex" :last-selected="lastSelected" :selected-count-badge="false"
                            @update:state="paginationData.setState" @navigate="paginationData.navigateTo" @select="updateSelect"
                            @dblclick="openBlock" @enter="openBlock" @contextmenu="menu.popup"/>
    </div>
</template>

<style module lang="sass">
.root
    position: relative
    width: 100%
    height: 100%
</style>
