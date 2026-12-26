<script setup lang="ts">
import { Button, Block, Separator } from "@/components/universal"
import { BasePane, PageBody } from "@/components/layout"
import { BrowserTeleport } from "@/components/logical"
import { ElementPopupMenu } from "@/components/interaction"
import { SearchBox, SearchResultInfo, LockOnButton } from "@/components-business/top-bar"
import { FolderTable } from "@/components-module/data"
import { MenuItem } from "@/modules/popup-menu"
import { installFolderContext } from "@/services/main/folder"
import FolderListPane from "./FolderListPane.vue"

const {
    listview: { loading, data },
    selector: { selected, selectedIndex, lastSelected, update: updateSelect },
    editableLockOn,
    operators: { editPosition, openCreatePosition, createItem, renameItem, setPinned, moveItem, deleteItem, openDetail },
    search: { searchText, searchInfo, folderTableRef, next, prev }
} = installFolderContext()

const ellipsisMenuItems = () => <MenuItem<undefined>[]>[
    {type: "checkbox", label: "解除编辑锁定", checked: editableLockOn.value, click: () => editableLockOn.value = !editableLockOn.value},
]

const onSearchBoxEnter = (nv: boolean) => {
    if(!nv) next()
}

</script>

<template>
    <BrowserTeleport to="top-bar">
        <SearchBox placeholder="在此处搜索" v-model:value="searchText" @enter="onSearchBoxEnter"/>
        <SearchResultInfo v-if="searchInfo !== null" :current="searchInfo.current" :total="searchInfo.total" @prev="prev" @next="next"/>
        <Separator/>
        <LockOnButton v-model:value="editableLockOn"/>
        <ElementPopupMenu :items="ellipsisMenuItems" position="bottom" v-slot="{ popup, setEl }">
            <Button :ref="setEl" class="flex-item no-grow-shrink" square icon="ellipsis-v" @click="popup"/>
        </ElementPopupMenu>
    </BrowserTeleport>

    <BrowserTeleport to="panel">
        <BasePane :show-close-button="false">
            <FolderListPane/>
        </BasePane>
    </BrowserTeleport>

    <PageBody>
        <div :class="$style.root">
            <Block :class="$style['table-block']" overflow="hidden">
                <FolderTable v-if="!loading && (data?.length || editPosition)" ref="folderTableRef" :folders="data" editable :droppable="editableLockOn" v-model:edit-position="editPosition"
                             :selected="selected" :selected-index="selectedIndex" :last-selected="lastSelected"
                             @select="updateSelect" @update:pinned="setPinned"
                             @create="createItem" @rename="renameItem" @move="moveItem" @delete="deleteItem" @enter="openDetail"/>
                <div v-else-if="!loading" :class="$style.empty">
                    <Button size="small" type="success" icon="plus" @click="openCreatePosition">创建第一个节点或目录</Button>
                </div>
            </Block>
        </div>
    </PageBody>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.root
    overflow-y: auto
    height: 100%
    width: 100%
    padding: size.$spacing-3 size.$spacing-4
    box-sizing: border-box

.table-block
    min-height: 100%
    box-sizing: border-box

.empty
    padding: size.$spacing-3
</style>
