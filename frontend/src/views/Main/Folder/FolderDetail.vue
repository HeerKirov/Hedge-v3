<script setup lang="ts">
import { Button, Separator } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { BrowserTeleport } from "@/components/logical"
import { PageBody } from "@/components/layout"
import { DataRouter, FitTypeButton, ColumnNumButton, LockOnButton } from "@/components-business/top-bar"
import { IllustImageDataset } from "@/components-module/data"
import { IllustDetailPane } from "@/components-module/common"
import { EmbedPreview } from "@/components-module/preview"
import { InspectPageLayer, InspectTopBarTools } from "@/components-module/inspect"
import { inspectViewModeMenuItems } from "@/components-module/inspect/menu"
import { FolderImage } from "@/functions/http-client/api/folder"
import { MenuItem, useDynamicPopupMenu } from "@/modules/popup-menu"
import { useFolderDetailPanel } from "@/services/main/folder"

const {
    data, deleteItem,
    listview: { listview, paginationData: { data: paginationData, state, setState, navigateTo } },
    listviewController: { viewMode, fitType, columnNum, editableLockOn },
    selector: { selected, selectedIndex, lastSelected, update: updateSelect },
    paneState,
    operators,
    inspect
} = useFolderDetailPanel()

const ellipsisMenuItems = () => <MenuItem<undefined>[]>[
    {type: "checkbox", label: "解除编辑锁定", checked: editableLockOn.value, click: () => editableLockOn.value = !editableLockOn.value},
    {type: "separator"},
    ...inspectViewModeMenuItems(inspect, viewMode),
    {type: "separator"},
    {type: "normal", label: "删除此目录", click: deleteItem}
]

const menu = useDynamicPopupMenu<FolderImage>((folderImage, { alt }) => [
    {type: "normal", label: "打开", click: i => operators.openDetailByClick(i.id)},
    {type: "normal", label: "在单独窗口查看", click: operators.openInNewWindow},
    {type: "separator"},
    {type: "normal", label: "预览", click: operators.openPreviewBySpace},
    {type: "separator"},
    {type: "checkbox", label: "标记为收藏", checked: folderImage.favorite, click: i => operators.modifyFavorite(i, !i.favorite)},
    {type: "separator"},
    {type: "normal", label: "暂存", click: operators.addToStagingPost},
    operators.stagingPostCount.value > 0 && editableLockOn.value
        ? {type: "normal", label: `将暂存的${operators.stagingPostCount.value}项添加到此处`, click: operators.popStagingPost}
        : {type: "normal", label: "将暂存的项添加到此处", enabled: false},
    {type: "separator"},
    {type: "normal", label: alt ? "以推荐参数创建集合" : "创建图像集合", click: i => operators.createCollection(i, alt)},
    {type: "normal", label: "创建画集…", click: operators.createBook},
    {type: "normal", label: "编辑关联组", click: operators.editAssociate},
    {type: "normal", label: "添加到目录…", click: operators.addToFolder},
    {type: "normal", label: "图像替换…", click: operators.cloneImage},
    {type: "separator"},
    {type: "normal", label: alt ? "创建相似项查找任务" : "查找相似项", click: i => operators.findSimilarOfImage(i, alt)},
    {type: "normal", label: "导出", click: operators.exportItem},
    {type: "separator"},
    {type: "normal", label: "删除项目", click: operators.deleteItem},
    {type: "normal", label: "从目录移除此项目", click: i => operators.removeItemFromFolder(i, data.value!.id) }
])

</script>

<template>
    <BrowserTeleport to="top-bar">
        <LockOnButton v-model:value="editableLockOn"/>
        <Separator/>
        <InspectTopBarTools v-if="inspect.active.value"/>
        <template v-else>
            <DataRouter :state="state" @navigate="navigateTo"/>
            <FitTypeButton v-if="viewMode === 'grid'" v-model:value="fitType"/>
            <ColumnNumButton v-if="viewMode === 'grid'" v-model:value="columnNum"/>
        </template>
        <ElementPopupMenu :items="ellipsisMenuItems" position="bottom" v-slot="{ popup, setEl }">
            <Button :ref="setEl" class="flex-item no-grow-shrink" square icon="ellipsis-v" @click="popup"/>
        </ElementPopupMenu>
    </BrowserTeleport>

    <BrowserTeleport to="panel">
        <IllustDetailPane tab-scope="folder-detail"/>
    </BrowserTeleport>

    <PageBody>
        <InspectPageLayer>
            <IllustImageDataset :data="paginationData" :state="state" :query-instance="listview.proxy"
                                :view-mode="inspect.gridDocked.value ? 'grid' : viewMode" :fit-type="fitType" :column-num="inspect.gridDocked.value ? inspect.columnNum.value : columnNum" draggable :droppable="editableLockOn"
                                :selected="selected" :selected-index="selectedIndex" :last-selected="lastSelected" :selected-count-badge="!inspect.active.value && !paneState.visible.value"
                                @update:state="setState" @navigate="navigateTo" @select="updateSelect" @contextmenu="menu.popup"
                                @dblclick="operators.openDetailByClick" @enter="operators.openDetailByEnter" @space="operators.openPreviewBySpace"
                                @drop="operators.dataDrop"/>
        </InspectPageLayer>
        <EmbedPreview v-if="!inspect.active.value"/>
    </PageBody>
</template>
