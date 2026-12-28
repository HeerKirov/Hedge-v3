<script setup lang="ts">
import { Button, Separator } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { BrowserTeleport } from "@/components/logical"
import { BottomLayout, PageBody } from "@/components/layout"
import { EmbedPreview } from "@/components-module/preview"
import { IllustImageDataset } from "@/components-module/data"
import { BookTabDetailInfo, IllustDetailPane } from "@/components-module/common"
import { LockOnButton, DataRouter, FitTypeButton, ColumnNumButton } from "@/components-business/top-bar"
import { InspectPageLayer, InspectTopBarTools } from "@/components-module/inspect"
import { inspectViewModeMenuItems } from "@/components-module/inspect/menu"
import { BookImage } from "@/functions/http-client/api/book"
import { useBookDetailContext } from "@/services/main/book"
import { useEntityPanelAutoSwitch } from "@/services/base/panel-state"
import { useCurrentTab } from "@/modules/browser"
import { MenuItem, useDynamicPopupMenu } from "@/modules/popup-menu"
import { computed } from "vue"

const {
    target: { path, data, deleteItem, toggleFavorite },
    listview: { listview, paginationData: { data: paginationData, state, setState, navigateTo } },
    listviewController: { viewMode, fitType, columnNum, editableLockOn },
    selector: { selected, selectedIndex, lastSelected, update: updateSelect },
    paneState,
    operators,
    inspect
} = useBookDetailContext()

const { active } = useCurrentTab()!
useEntityPanelAutoSwitch(computed(() => selected.value.length > 0), active)

const ellipsisMenuItems = () => <MenuItem<undefined>[]>[
    {type: "checkbox", label: "解除编辑锁定", checked: editableLockOn.value, click: () => editableLockOn.value = !editableLockOn.value},
    {type: "separator"},
    ...inspectViewModeMenuItems(inspect, viewMode),
    {type: "separator"},
    {type: "normal", label: "删除此画集", click: deleteItem}
]

const menu = useDynamicPopupMenu<BookImage>((bookImage, { alt }) => [
    {type: "normal", label: "打开", click: i => operators.openDetailByClick(i.id)},
    {type: "normal", label: "在单独窗口查看", click: operators.openInNewWindow},
    {type: "separator"},
    {type: "normal", label: "预览", click: operators.openPreviewBySpace},
    {type: "separator"},
    {type: "checkbox", label: "标记为收藏", checked: bookImage.favorite, click: i => operators.modifyFavorite(i, !i.favorite)},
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
    {type: "normal", label: "从画集移除此项目", click: i => operators.removeItemFromBook(i, path.value) }
])

</script>

<template>
    <BrowserTeleport to="top-bar">
        <Button class="flex-item no-grow-shrink" square icon="heart" :type="data?.favorite ? 'danger' : 'secondary'" @click="toggleFavorite"/>
        <Separator/>
        <LockOnButton v-model:value="editableLockOn"/>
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

    <BrowserTeleport to="entity-panel">
        <BottomLayout :container-class="$style['entity-scroll']">
            <BookTabDetailInfo :book="data"/>
        </BottomLayout>
    </BrowserTeleport>

    <BrowserTeleport to="panel">
        <IllustDetailPane tab-scope="book-detail"/>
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

<style module lang="sass">
@use "@/styles/base/size"

.entity-scroll
    box-sizing: border-box
    padding: size.$spacing-2 size.$spacing-4 size.$spacing-4
</style>

