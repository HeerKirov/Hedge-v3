<script setup lang="ts">
import { Button, Separator } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { BrowserTeleport } from "@/components/logical"
import { AttachFilter, AttachTemplate, DataRouter, FitTypeButton, ColumnNumButton } from "@/components-business/top-bar"
import { LoadingScreen, StorageFileDetailPane } from "@/components-module/common"
import { StorageFileDataset } from "@/components-module/data"
import { BlockFileItem } from "@/functions/http-client/api/file-storage"
import { MenuItem, useDynamicPopupMenu } from "@/modules/popup-menu"
import { installFileListContext, useFileMaintenance } from "@/services/main/file-storage"

const props = defineProps<{
    block: string
}>()

const {
    listview,
    paginationData,
    queryFilter,
    listviewController: {viewMode, fitType, columnNum},
    selector: {selected, selectedIndex, lastSelected, update: updateSelect},
    paneState,
} = installFileListContext(props.block)

const { regenerateThumbnails, convertFormats } = useFileMaintenance(() => listview.refresh())

const selectedFileIds = () => selected.value.length > 0 ? selected.value : []

const regenerateSelected = () => {
    const fileIds = selectedFileIds()
    if(fileIds.length > 0) regenerateThumbnails({fileIds}, `选中的 ${fileIds.length} 个文件`)
}

const convertSelected = () => {
    const fileIds = selectedFileIds()
    if(fileIds.length > 0) convertFormats({fileIds}, `选中的 ${fileIds.length} 个文件`)
}

const regenerateBlock = () => regenerateThumbnails({block: props.block}, `区块 ${props.block}`)

const convertBlock = () => convertFormats({block: props.block}, `区块 ${props.block}`)

const attachFilterTemplates: AttachTemplate[] = [
    {
        type: "radio",
        field: "extension",
        options: [
            {label: "JPG", value: "jpg", icon: "file-image"},
            {label: "PNG", value: "png", icon: "file-image"},
            {label: "GIF", value: "gif", icon: "file-image"},
            {label: "WEBP", value: "webp", icon: "file-image"},
            {label: "MP4", value: "mp4", icon: "video"},
            {label: "WebM", value: "webm", icon: "video"},
        ],
    },
    {type: "separator"},
    {
        type: "order",
        items: [
            {label: "按 ID", value: "id"},
            {label: "按文件名", value: "fileName"},
            {label: "按大小", value: "size"},
            {label: "按扩展名", value: "extension"},
        ],
        defaultValue: "id",
        defaultDirection: "descending",
    },
]

const ellipsisMenuItems = () => <MenuItem<undefined>[]>[
    {type: "radio", checked: viewMode.value === "row", label: "列表模式", click: () => viewMode.value = "row"},
    {type: "radio", checked: viewMode.value === "grid", label: "网格模式", click: () => viewMode.value = "grid"},
    {type: "separator"},
    {type: "normal", label: "重新生成选中项缩略图", enabled: selected.value.length > 0, click: regenerateSelected},
    {type: "normal", label: "转换选中项格式", enabled: selected.value.length > 0, click: convertSelected},
    {type: "separator"},
    {type: "normal", label: "重新生成本区块缩略图", click: regenerateBlock},
    {type: "normal", label: "转换本区块格式", click: convertBlock},
]

const menu = useDynamicPopupMenu<BlockFileItem>(() => [
    {type: "normal", label: "重新生成选中项缩略图", enabled: selected.value.length > 0, click: regenerateSelected},
    {type: "normal", label: "转换选中项格式", enabled: selected.value.length > 0, click: convertSelected},
    {type: "separator"},
    {type: "normal", label: "重新生成本区块缩略图", click: regenerateBlock},
    {type: "normal", label: "转换本区块格式", click: convertBlock},
])

</script>

<template>
    <BrowserTeleport to="top-bar">
        <AttachFilter :templates="attachFilterTemplates" v-model:value="queryFilter"/>
        <DataRouter :state="paginationData.state.value" @navigate="paginationData.navigateTo"/>
        <Separator/>
        <FitTypeButton v-if="viewMode === 'grid'" class="mr-1" v-model:value="fitType"/>
        <ColumnNumButton v-if="viewMode === 'grid'" class="mr-1" v-model:value="columnNum"/>
        <ElementPopupMenu :items="ellipsisMenuItems" position="bottom" v-slot="{ popup, setEl }">
            <Button class="flex-item no-grow-shrink" :ref="setEl" square icon="ellipsis-v" @click="popup"/>
        </ElementPopupMenu>
    </BrowserTeleport>

    <BrowserTeleport to="panel">
        <StorageFileDetailPane/>
    </BrowserTeleport>

    <div :class="$style.root">
        <StorageFileDataset :data="paginationData.data.value" :state="paginationData.state.value" :query-instance="listview.proxy"
                            :view-mode="viewMode" :fit-type="fitType" :column-num="columnNum"
                            :selected="selected" :selected-index="selectedIndex" :last-selected="lastSelected" :selected-count-badge="!paneState.visible.value"
                            :draggable="false" :droppable="false"
                            @update:state="paginationData.setState" @navigate="paginationData.navigateTo" @select="updateSelect"
                            @contextmenu="menu.popup"/>
        <LoadingScreen :loading="paginationData.status.value.loading"/>
    </div>
</template>

<style module lang="sass">
.root
    position: relative
    width: 100%
    height: 100%
</style>
