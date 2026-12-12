<script setup lang="ts">
import { computed, nextTick } from "vue"
import { Button, Icon } from "@/components/universal"
import { Input } from "@/components/form"
import { BottomLayout } from "@/components/layout"
import { SearchResultInfo } from "@/components-business/top-bar"
import { FolderTable } from "@/components-module/data"
import { FolderTreeNode } from "@/functions/http-client/api/folder"
import { useFolderTableSearch } from "@/services/common/folder"
import { AddToFolderProps, useAddToFolderContext } from "./context"

const props = defineProps<{
    p: AddToFolderProps
}>()

const emit = defineEmits<{
    (e: "close"): void
}>()

const resolve = () => {
    props.p.resolve?.()
    emit("close")
}

const { folderTree, recentFolders, hasDuplicates, selectedId, submit } = useAddToFolderContext(computed(() => props.p.illustIds), resolve)

const { searchText, searchInfo, folderTableRef, next, prev } = useFolderTableSearch(folderTree)

const recentRows = new Map<number, HTMLElement>()

const setRecentRow = (id: number, el: unknown) => {
    if(el instanceof HTMLElement) recentRows.set(id, el)
    else if(el == null) recentRows.delete(id)
}

const selectFromTree = (id: number | null) => {
    selectedId.value = id
    if(id !== null) {
        nextTick(() => recentRows.get(id)?.scrollIntoView({block: "nearest"})).finally()
    }
}

const selectFromRecent = (id: number) => {
    selectedId.value = id
    folderTableRef.value?.jumpTo(id)
}

const confirmTree = (folder: FolderTreeNode) => {
    selectFromTree(folder.id)
    submit()
}

const confirmRecent = (id: number) => {
    selectFromRecent(id)
    submit()
}

</script>

<template>
    <BottomLayout>
        <div class="flex jc-between align-center mt-2 mb-2">
            <div class="pl-1">
                <p class="is-font-size-large">添加图像到目录</p>
                <p>选择要将图像添加到的目录：</p>
            </div>
            <div class="flex align-center no-wrap">
                <Input size="small" width="medium" placeholder="搜索目录" update-on-input focus-on-keypress="Meta+KeyF"
                       :value="searchText" @update:value="searchText = $event" @enter="next"/>
                <SearchResultInfo v-if="searchInfo !== null" size="small" :current="searchInfo.current" :total="searchInfo.total" @prev="prev" @next="next"/>
            </div>
        </div>
        <div class="flex gap-2">
            <div :class="[$style.column, $style.tree]">
                <p class="mb-1 pl-1 is-font-size-small has-text-secondary">所有目录</p>
                <div :class="$style['scroll-content']">
                    <FolderTable ref="folderTableRef" :folders="folderTree" mode="simple"
                                 :selected="selectedId !== null ? [selectedId] : []" :last-selected="selectedId"
                                 @select="(_, last) => selectFromTree(last)" @enter="confirmTree"/>
                </div>
            </div>
            <div :class="[$style.column, $style.recent]">
                <p class="mb-1 pl-1 is-font-size-small has-text-secondary">最近使用</p>
                <div :class="$style['scroll-content']">
                    <table class="table hover round standard-td w-100">
                        <tbody>
                            <tr v-for="row in recentFolders ?? []" :key="row.id" :ref="el => setRecentRow(row.id, el)"
                                :class="{'selected': selectedId === row.id}" @click="selectFromRecent(row.id)" @dblclick="confirmRecent(row.id)">
                                <td class="pl-1">
                                    <Icon icon="folder"/>
                                    {{row.address.join("/")}}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <p v-if="recentFolders !== undefined && recentFolders.length === 0" class="pl-1 has-text-secondary">暂无最近使用</p>
                </div>
            </div>
        </div>

        <template #bottom>
            <div class="mt-2 flex jc-between align-center">
                <span v-if="hasDuplicates" class="ml-2 is-line-height-std">有图像已存在于此，会将图像移动到新位置。</span>
                <span v-else/>
                <Button mode="filled" type="primary" icon="check" :disabled="selectedId === null" @click="submit">{{hasDuplicates ? "移动" : "确认"}}</Button>
            </div>
        </template>
    </BottomLayout>
</template>

<style module lang="sass">
.column
    min-width: 0

.tree
    flex: 2 1 0

.recent
    flex: 1 1 0

.scroll-content
    overflow-y: auto
    max-height: 40vh
</style>
