<script setup lang="ts">
import { Button } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { BrowserTeleport } from "@/components/logical"
import { PageBody } from "@/components/layout"
import { IllustImageDataset } from "@/components-module/data"
import { IllustDetailPane } from "@/components-module/common"
import { EmbedPreview } from "@/components-module/preview"
import { InspectPageLayer, InspectTopBarTools } from "@/components-module/inspect"
import { inspectViewModeMenuItems } from "@/components-module/inspect/menu"
import { DataRouter, FitTypeButton, ColumnNumButton } from "@/components-business/top-bar"
import { Illust } from "@/functions/http-client/api/illust"
import { MenuItem, useDynamicPopupMenu } from "@/modules/popup-menu"
import { useAssociateContext } from "@/services/main/illust"

const {
    paneState,
    listview: { listview, paginationData: { data, state, setState, navigateTo } },
    listviewController: { viewMode, fitType, columnNum },
    selector: { selected, selectedIndex, lastSelected, update: updateSelect },
    operators,
    inspect
} = useAssociateContext()

const ellipsisMenuItems = () => <MenuItem<undefined>[]>[
    ...inspectViewModeMenuItems(inspect, viewMode),
    {type: "separator"},
    {type: "submenu", label: "更改图像", enabled: selected.value.length > 0, submenu: [
        {type: "normal", label: "图像格式转换", click: () => operators.fileEdit(undefined, "convertFormat")},
    ]},
]

const menu = useDynamicPopupMenu<Illust>((illust, { alt }) => [
    {type: "normal", label: "打开", click: i => operators.openDetailByClick(i.id)},
    {type: "normal", label: illust.type === "COLLECTION" ? "在新窗口中打开集合" : "在单独窗口查看", click: operators.openInNewWindow},
    {type: "separator"},
    {type: "normal", label: "在时间分区显示", click: i => operators.openImageInPartition(i.id)},
    {type: "normal", label: "在新标签页的时间分区显示", click: i => operators.openImageInPartition(i.id, "NEW_TAB")},
    {type: "separator"},
    {type: "normal", label: "预览", click: operators.openPreviewBySpace},
    {type: "separator"},
    {type: "checkbox", label: "标记为收藏", checked: illust.favorite, click: i => operators.modifyFavorite(i, !i.favorite)},
    {type: "separator"},
    {type: "normal", label: "暂存", click: operators.addToStagingPost},
    {type: "separator"},
    {type: "normal", label: alt ? "以推荐参数创建集合" : "创建图像集合", click: i => operators.createCollection(i, alt)},
    {type: "normal", label: "创建画集…", click: operators.createBook},
    {type: "normal", label: "编辑关联组", click: operators.editAssociate},
    {type: "normal", label: "添加到目录…", click: operators.addToFolder},
    {type: "normal", label: "图像替换…", click: operators.cloneImage},
    {type: "separator"},
    {type: "submenu", label: "快捷排序", enabled: selected.value.length > 1, submenu: [
        {type: "normal", label: "将时间分区集中在最多的那天", click: i => operators.batchUpdateTimeSeries(i, "SET_PARTITION_TIME_MOST")},
        {type: "normal", label: "将时间分区设为最早的那天", click: i => operators.batchUpdateTimeSeries(i, "SET_PARTITION_TIME_EARLIEST")},
        {type: "normal", label: "将时间分区设为最晚的那天", click: i => operators.batchUpdateTimeSeries(i, "SET_PARTITION_TIME_LATEST")},
        {type: "separator"},
        {type: "normal", label: "将排序时间集中在最多的那天", click: i => operators.batchUpdateTimeSeries(i, "SET_ORDER_TIME_MOST")},
        {type: "normal", label: "倒置排序时间", click: i => operators.batchUpdateTimeSeries(i, "SET_ORDER_TIME_REVERSE")},
        {type: "normal", label: "均匀分布排序时间", click: i => operators.batchUpdateTimeSeries(i, "SET_ORDER_TIME_UNIFORMLY")},
        {type: "separator"},
        {type: "normal", label: "按文件名顺序重设排序时间", click: i => operators.batchUpdateTimeSeries(i, "SET_ORDER_TIME_BY_FILENAME")},
        {type: "normal", label: "按来源顺序重设排序时间", click: i => operators.batchUpdateTimeSeries(i, "SET_ORDER_TIME_BY_SOURCE_ID")},
    ]},
    {type: "normal", label: "导出", click: operators.exportItem},
    {type: "separator"},
    {type: "normal", label: "删除项目", click: operators.deleteItem}
])

</script>

<template>
    <BrowserTeleport to="top-bar">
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
        <IllustDetailPane tab-scope="associate"/>
    </BrowserTeleport>

    <PageBody>
        <InspectPageLayer>
            <IllustImageDataset :data="data" :state="state" :query-instance="listview.proxy" partition-header
                                :view-mode="inspect.gridDocked.value ? 'grid' : viewMode" :fit-type="fitType" :column-num="inspect.gridDocked.value ? inspect.columnNum.value : columnNum" draggable
                                :selected="selected" :selected-index="selectedIndex" :last-selected="lastSelected" :selected-count-badge="!inspect.active.value && !paneState.visible.value"
                                @update:state="setState" @navigate="navigateTo" @select="updateSelect" @contextmenu="menu.popup"
                                @dblclick="operators.openDetailByClick"
                                @enter="operators.openDetailByEnter" @space="operators.openPreviewBySpace"
                                @drop="operators.dataDrop"/>
        </InspectPageLayer>
        <EmbedPreview v-if="!inspect.active.value"/>
    </PageBody>
</template>
