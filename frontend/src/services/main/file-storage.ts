import { computed, ref, watch } from "vue"
import { installation } from "@/utils/reactivity"
import { useListViewContext } from "@/services/base/list-view-context"
import { BlockFileItem, BlockFileListFilter, BlockStorageListFilter, BlockStorageSummary, FileMaintenanceForm } from "@/functions/http-client/api/file-storage"
import type { ModifiedEvent } from "@/functions/fetch/query-listview/query-instance"
import { useSelectedState } from "@/services/base/selected-state"
import { useWindowDetailPaneState } from "@/services/base/panel-state"
import { useListeningEvent } from "@/utils/emitter"
import { useStorageFileViewController } from "@/services/base/view-controller"
import { usePostFetchHelper } from "@/functions/fetch"
import { useMessageBox } from "@/modules/message-box"
import { useToast } from "@/modules/toast"
import { useHomepageState } from "@/services/main/homepage"

export const [installBlockListContext, useBlockListContext] = installation(function() {
    const listview = useBlockListView()
    const selector = useSelectedState({queryListview: listview.listview, keyOf: item => item.name ? parseInt(item.name, 16) : -1})

    return {listview, selector}
})

function useBlockListView() {
    return useListViewContext<BlockStorageSummary, number, BlockStorageListFilter>({
        defaultFilter: {order: "-name"},
        request: client => async (offset, limit, filter) => {
            const response = await client.fileStorage.listBlocks(filter)
            if(response.ok) {
                return {ok: true, status: 200, data: {total: response.data.length, result: response.data.slice(offset, offset + limit)}}
            }else{
                return {ok: false, exception: response.exception, data: {total: 0, result: []}}
            }
        },
        keyOf: item => item.name ? parseInt(item.name, 16) : -1
    })
}

type BlockListviewModifiedEvent =
    | ModifiedEvent<BlockStorageSummary>
    | {type: "FILTER_UPDATED"}
    | {type: "REFRESH"}

export function useBlockDetailPane() {
    const { listview: listViewCtx, selector } = useBlockListContext()
    const queryListview = listViewCtx.listview

    const path = computed(() => selector.lastSelected.value ?? selector.selected.value[selector.selected.value.length - 1] ?? null)

    const data = ref<BlockStorageSummary | null>(null)
    const loading = ref(false)

    const refreshDetail = async () => {
        const p = path.value
        if(p === null) {
            data.value = null
            loading.value = false
            return
        }
        loading.value = true
        const idx = await queryListview.proxy.findByKey(p)
        if(idx === undefined) {
            data.value = null
        }else{
            data.value = await queryListview.proxy.queryOne(idx)
        }
        loading.value = false
    }

    watch(path, () => { void refreshDetail() }, {immediate: true})

    useListeningEvent(queryListview.modifiedEvent, (e: BlockListviewModifiedEvent) => {
        if(e.type === "FILTER_UPDATED" || e.type === "REFRESH") {
            void refreshDetail()
        }else if(e.type === "MODIFY") {
            if(path.value !== null && (e.value.name ? parseInt(e.value.name, 16) : -1) === path.value) {
                data.value = e.value
            }
        }else if(e.type === "REMOVE") {
            if(path.value !== null && (e.oldValue.name ? parseInt(e.oldValue.name, 16) : -1) === path.value) {
                data.value = null
            }
        }
    })

    return {path, data, loading, selector, refreshDetail}
}

export const [installFileListContext, useFileListContext] = installation(function(block: string) {
    const { listview, paginationData, queryFilter } = useBlockFileListView(block)
    const listviewController = useStorageFileViewController()
    const selector = useSelectedState({alias: "file", queryListview: listview, keyOf: item => item.id})
    const paneState = useWindowDetailPaneState()

    return {block, listview, paginationData, queryFilter, listviewController, selector, paneState}
})

function useBlockFileListView(block: string) {
    return useListViewContext<BlockFileItem, number, BlockFileListFilter>({
        defaultFilter: {order: "-id"},
        request: client => async (offset, limit, filter) => {
            return await client.fileStorage.listBlockFiles(block, {offset, limit, ...filter})
        },
        keyOf: item => item.id
    })
}

type FileListviewModifiedEvent =
    | ModifiedEvent<BlockFileItem>
    | {type: "FILTER_UPDATED"}
    | {type: "REFRESH"}

export function useFileDetailPane() {
    const { listview: listViewCtx, selector } = useFileListContext()
    const queryListview = listViewCtx

    const path = computed(() => selector.lastSelected.value ?? selector.selected.value[selector.selected.value.length - 1] ?? null)

    const data = ref<BlockFileItem | null>(null)
    const loading = ref(false)

    const refreshDetail = async () => {
        const p = path.value
        if(p === null) {
            data.value = null
            loading.value = false
            return
        }
        loading.value = true
        const idx = await queryListview.proxy.findByKey(p)
        if(idx === undefined) {
            data.value = null
        }else{
            data.value = await queryListview.proxy.queryOne(idx)
        }
        loading.value = false
    }

    watch(path, () => { void refreshDetail() }, {immediate: true})

    useListeningEvent(queryListview.modifiedEvent, (e: FileListviewModifiedEvent) => {
        if(e.type === "FILTER_UPDATED" || e.type === "REFRESH") {
            void refreshDetail()
        }else if(e.type === "MODIFY") {
            if(path.value !== null && e.value.id === path.value) {
                data.value = e.value
            }
        }else if(e.type === "REMOVE") {
            if(path.value !== null && e.oldValue.id === path.value) {
                data.value = null
            }
        }
    })

    return {path, data, loading, selector, refreshDetail}
}

export function useFileMaintenance(refresh: () => void) {
    const message = useMessageBox()
    const toast = useToast()
    const { backgroundTasks } = useHomepageState()
    const fetchRegenerate = usePostFetchHelper(client => client.fileStorage.regenerateThumbnails)
    const fetchConvert = usePostFetchHelper(client => client.fileStorage.convertFormats)

    watch(() => backgroundTasks.value?.some(task => task.type === "FILE_MAINTENANCE") ?? false, (active, wasActive) => {
        if(wasActive && !active) refresh()
    })

    const regenerateThumbnails = async (form: FileMaintenanceForm, scopeLabel: string, confirm: boolean = true) => {
        if(confirm && !await message.showYesNoMessage("confirm", `确定重新生成${scopeLabel}的缩略图吗？`, "将按当前缩略图格式设置重新生成。已打包的区块完成后会重新归档。")) {
            return false
        }
        const ok = await fetchRegenerate(form)
        if(ok) toast.toast("已提交缩略图重新生成任务", "success", "可在后台任务中查看进度。")
        return ok
    }

    const chooseConvertTarget = async (scopeLabel: string): Promise<"jpg" | "webp" | null> => {
        const choice = await message.showMessage({
            title: "确认",
            message: `将${scopeLabel}的原图转换为哪种格式？`,
            detailMessage: "PNG、JPEG 可以转换为 WEBP，PNG、WEBP 可以转换为 JPEG。不支持的文件会跳过。已打包的区块完成后会重新归档。",
            buttons: [
                {name: "JPEG", action: "jpg", type: "primary"},
                {name: "WEBP", action: "webp", type: "primary"},
                {name: "取消", action: "cancel"},
            ],
            enter: "webp",
            esc: "cancel",
        })
        return choice.action === "jpg" || choice.action === "webp" ? choice.action : null
    }

    const convertFormats = async (form: Omit<FileMaintenanceForm, "targetExtension">, scopeLabel: string, targetExtension?: "jpg" | "webp") => {
        const target = targetExtension ?? await chooseConvertTarget(scopeLabel)
        if(target == null) return false
        const ok = await fetchConvert({...form, targetExtension: target})
        if(ok) toast.toast("已提交格式转换任务", "success", "可在后台任务中查看进度。")
        return ok
    }

    return {regenerateThumbnails, convertFormats, chooseConvertTarget}
}
