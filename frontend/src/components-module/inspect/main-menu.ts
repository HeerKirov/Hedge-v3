import { computed } from "vue"
import { CommonIllust } from "@/functions/http-client/api/illust"
import { useAssets } from "@/functions/app"
import { useFetchReactive, usePostFetchHelper, usePostPathFetchHelper } from "@/functions/fetch"
import { useDialogService } from "@/components-module/dialog"
import { MenuItem, usePopupMenu } from "@/modules/popup-menu"
import { useToast } from "@/modules/toast"
import { useMessageBox } from "@/modules/message-box"
import { openLocalFile, openLocalFileInFolder } from "@/modules/others"
import { useBrowserTabs, useTabRoute } from "@/modules/browser"
import { platform } from "@/functions/ipc-client"
import { openImagesInPreviewWindow } from "@/views/preview/open"
import { useInspectContext } from "./context"

const VIDEO_EXTENSIONS = ["mp4", "webm", "ogv"]

function isVideoFile(item: CommonIllust) {
    return VIDEO_EXTENSIONS.includes(item.filePath.extension.toLowerCase())
}

function openInExternalAppLabel(item: CommonIllust) {
    if(platform === "darwin") {
        return isVideoFile(item) ? "用\"QuickTime Player.app\"打开" : "用\"预览.app\"打开"
    }
    return "在外部应用打开"
}

function revealInFolderLabel() {
    if(platform === "darwin") return "在访达中显示"
    if(platform === "win32") return "在文件资源管理器中显示"
    return "在文件管理器中显示"
}

export function useInspectMainMenu() {
    const inspect = useInspectContext()
    const dialog = useDialogService()
    const toast = useToast()
    const message = useMessageBox()
    const router = useTabRoute()
    const browserTabs = useBrowserTabs()
    const { assetsLocal } = useAssets()

    const fetchBatchUpdate = usePostFetchHelper(client => client.illust.batchUpdate)
    const fetchIllustDelete = usePostPathFetchHelper(client => client.illust.delete)
    const fetchStagingPostUpdate = usePostFetchHelper(client => client.stagingPost.update)
    const fetchPushHistory = usePostFetchHelper(client => client.searchUtil.history.push)
    const fetchFolderImagesPartialUpdate = usePostPathFetchHelper({
        request: client => client.folder.images.partialUpdate,
        handleErrorInRequest(e) {
            if(e.code === "REJECT") {
                message.showOkMessage("prompt", "不能选择节点作为添加对象。")
            }
        }
    })
    const { data: recentFoldersData } = useFetchReactive({
        get: client => client.searchUtil.history.folders
    })

    const recentFolder = computed(() => recentFoldersData.value?.[0] ?? null)

    const currentItem = () => inspect.currentItem.value
    const displayItem = () => inspect.displayItem.value
    const isCollectionDisplay = (item: CommonIllust) => item.type === "COLLECTION"

    const openInNewWindow = () => {
        const item = displayItem()
        if(item === null) return
        if(isCollectionDisplay(item)) {
            browserTabs.newWindow({routeName: "CollectionDetail", path: item.id})
        }else{
            openImagesInPreviewWindow([item.id])
        }
    }

    const openCollectionDetail = (at?: "newTab") => {
        const item = currentItem()
        if(item?.type !== "COLLECTION") return
        if(at === "newTab") {
            browserTabs.newTab({routeName: "CollectionDetail", path: item.id})
        }else{
            router.routePush({routeName: "CollectionDetail", path: item.id})
        }
    }

    const openInLocalPreference = async () => {
        const item = displayItem()
        if(item === null || isCollectionDisplay(item)) return
        openLocalFile(await assetsLocal(item.filePath.original))
    }

    const openInLocalFolder = async () => {
        const item = displayItem()
        if(item === null || isCollectionDisplay(item)) return
        openLocalFileInFolder(await assetsLocal(item.filePath.original))
    }

    const toggleFavorite = async () => {
        const item = displayItem()
        if(item === null) return
        await fetchBatchUpdate({target: [item.id], favorite: !item.favorite})
    }

    const addToStagingPost = async () => {
        const item = displayItem()
        if(item === null || isCollectionDisplay(item)) return
        await fetchStagingPostUpdate({action: "ADD", images: [item.id]})
    }

    const editMetaTag = () => {
        const item = displayItem()
        if(item === null) return
        dialog.metaTagEditor.editIdentity({type: isCollectionDisplay(item) ? "COLLECTION" : "IMAGE", id: item.id})
    }

    const editSourceData = () => {
        const item = displayItem()
        if(item?.source != null) {
            dialog.sourceDataEditor.edit({sourceSite: item.source.sourceSite, sourceId: item.source.sourceId})
        }
    }

    const editAssociate = () => {
        const item = displayItem()
        if(item === null || isCollectionDisplay(item)) return
        dialog.associateExplorer.editAssociate(item.id, [], "append", () => toast.toast("已编辑", "success", "已编辑关联组。"))
    }

    const addToFolder = () => {
        const item = displayItem()
        if(item === null) return
        dialog.addToFolder.addToFolder([item.id], () => toast.toast("已添加", "success", "已将图像添加到指定目录。"))
    }

    const addToRecentFolder = async () => {
        const item = displayItem()
        const folder = recentFolder.value
        if(item === null || folder === null) return
        const res = await fetchFolderImagesPartialUpdate(folder.id, {action: "ADD", images: [item.id]})
        if(res) {
            fetchPushHistory({type: "FOLDER", id: folder.id}).finally()
            toast.toast("已添加", "success", "已将图像添加到指定目录。")
        }
    }

    const findSimilar = () => {
        const item = displayItem()
        if(item === null || isCollectionDisplay(item)) return
        dialog.findSimilarTaskExplorer.quickFind([item.id])
    }

    const exportItem = () => {
        const item = displayItem()
        if(item === null) return
        dialog.externalExporter.export("ILLUST", [item.id])
    }

    const deleteItem = async () => {
        const item = displayItem()
        if(item === null) return
        if(isCollectionDisplay(item)) {
            const res = await message.showCheckBoxMessage("warn", "确定要删除此集合吗？集合内的图像不会被删除。", "此操作不可撤回。", [{key: "CHILDREN", name: "删除集合内图像"}, {key: "SHIFT", name: "彻底删除图像"}])
            if(res.ok) await fetchIllustDelete(item.id, {deleteCompletely: res.checks.includes("SHIFT"), deleteCollectionChildren: res.checks.includes("CHILDREN")})
        }else{
            const res = await message.showCheckBoxMessage("warn", "确定要删除此项吗？", "被删除的项将放入「已删除」归档。", [{key: "SHIFT", name: "彻底删除图像"}])
            if(res.ok) await fetchIllustDelete(item.id, {deleteCompletely: res.checks.includes("SHIFT")})
        }
    }

    const menu = usePopupMenu(() => {
        const item = displayItem()
        if(item === null) return []
        const collection = currentItem()?.type === "COLLECTION"
        const collectionDisplay = isCollectionDisplay(item)
        const items: (MenuItem<undefined> | null)[] = [
            {type: "normal", label: collectionDisplay ? "在新窗口中打开集合" : "在单独窗口查看", click: openInNewWindow},
            collection ? {type: "normal", label: "查看集合详情", click: () => openCollectionDetail()} : null,
            collection ? {type: "normal", label: "在新标签页打开集合", click: () => openCollectionDetail("newTab")} : null,
            {type: "separator"},
            !collectionDisplay ? {type: "normal", label: openInExternalAppLabel(item), click: () => openInLocalPreference().finally()} : null,
            !collectionDisplay ? {type: "normal", label: revealInFolderLabel(), click: () => openInLocalFolder().finally()} : null,
            !collectionDisplay ? {type: "separator"} : null,
            {type: "checkbox", label: "标记为收藏", checked: item.favorite, click: () => toggleFavorite().finally()},
            {type: "separator"},
            !collectionDisplay ? {type: "normal", label: "暂存", click: () => addToStagingPost().finally()} : null,
            !collectionDisplay ? {type: "separator"} : null,
            {type: "normal", label: "编辑标签", click: editMetaTag},
            !collectionDisplay ? {type: "normal", label: "编辑来源数据", enabled: item.source != null, click: editSourceData} : null,
            !collectionDisplay ? {type: "normal", label: "编辑关联组", click: editAssociate} : null,
            {type: "normal", label: "添加到目录…", click: addToFolder},
            recentFolder.value ? {type: "normal", label: `添加到目录"${recentFolder.value.address.join("/")}"`, click: () => addToRecentFolder().finally()} : null,
            !collectionDisplay ? {type: "normal", label: "查找相似项", click: findSimilar} : null,
            {type: "separator"},
            {type: "normal", label: "导出", click: exportItem},
            {type: "separator"},
            {type: "normal", label: collectionDisplay ? "删除集合项目" : "删除此项目", click: () => deleteItem().finally()}
        ]
        return items.filter((entry): entry is MenuItem<undefined> => entry !== null)
    })

    const popup = (e: MouseEvent) => {
        if(displayItem() === null) return
        menu.popup(undefined, {x: e.clientX, y: e.clientY})
    }

    return { popup }
}
