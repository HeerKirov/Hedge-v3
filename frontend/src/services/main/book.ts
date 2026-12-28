import { computed, Ref, watch } from "vue"
import { installation } from "@/utils/reactivity"
import { Book, BookQueryFilter, DetailBook } from "@/functions/http-client/api/book"
import { flatResponse, mapResponse } from "@/functions/http-client"
import { useFetchEndpoint, useRetrieveHelper } from "@/functions/fetch"
import { useMessageBox } from "@/modules/message-box"
import { useBrowserTabs, useDocumentTitle, usePath, useTabRoute } from "@/modules/browser"
import { useDialogService } from "@/components-module/dialog"
import { useListViewContext } from "@/services/base/list-view-context"
import { QuerySchemaContext, useQuerySchema } from "@/services/base/query-schema"
import { useBookViewController, useIllustViewController } from "@/services/base/view-controller"
import { useNavigationItem } from "@/services/base/side-nav-records"
import { useWindowDetailPaneState } from "@/services/base/panel-state"
import { useSelectedState, useSingleSelectedState } from "@/services/base/selected-state"
import { installIllustListviewContext, useImageDatasetOperators } from "@/services/common/illust"
import { installPreviewService } from "@/components-module/preview"
import { installInspectContext } from "@/components-module/inspect"
import { translateQuerySchemaToString } from "@/utils/translation"

export const [installBookContext, useBookContext] = installation(function () {
    const querySchema = useQuerySchema("BOOK")
    const listview = useListView(querySchema)
    const listviewController = useBookViewController()
    const selector = useSingleSelectedState({queryListview: listview.listview, keyOf: i => i.id})
    const operators = useOperators()

    useDocumentTitle(() => translateQuerySchemaToString(querySchema.schema.value), {asSuffix: true})

    return {listview, querySchema, listviewController, selector, operators}
})

function useListView(querySchema: QuerySchemaContext) {
    const listview = useListViewContext({
        defaultFilter: <BookQueryFilter>{order: "-updateTime"},
        request: client => (offset, limit, filter) => client.book.list({offset, limit, ...filter}),
        keyOf: item => item.id,
        eventFilter: {
            filter: ["entity/book/created", "entity/book/updated", "entity/book/deleted", "entity/book/images/changed"],
            operation({ event, refresh, updateKey, removeKey }) {
                if(event.eventType === "entity/book/created") {
                    refresh()
                }else if((event.eventType === "entity/book/updated" && event.listUpdated) || event.eventType === "entity/book/images/changed") {
                    updateKey(event.bookId)
                }else if(event.eventType === "entity/book/deleted") {
                    removeKey(event.bookId)
                }
            },
            request: client => async items => flatResponse(await Promise.all(items.map(a => client.book.get(a.id))))
        }
    })

    const status = computed(() => ({
        loading: listview.paginationData.status.value.loading || querySchema.status.value.loading,
        timeCost: (listview.paginationData.status.value.timeCost ?? 0) + (querySchema.status.value.timeCost ?? 0)
    }))

    watch(querySchema.query, query => listview.queryFilter.value.query = query, {immediate: true})

    return {...listview, status}
}

function useOperators() {
    const messageBox = useMessageBox()
    const router = useTabRoute()
    const browserTabs = useBrowserTabs()
    const dialog = useDialogService()

    const retrieveHelper = useRetrieveHelper({
        update: client => client.book.update,
        delete: client => client.book.delete
    })

    const openBookView = (book: Book) => {
        router.routePush({routeName: "BookDetail", path: book.id})
    }

    const openInNewTab = (book: Book) => {
        browserTabs.newTab({routeName: "BookDetail", path: book.id})
    }

    const openInNewWindow = (book: Book) => {
        browserTabs.newWindow({routeName: "BookDetail", path: book.id})
    }

    const exportItem = (book: Book) => {
        dialog.externalExporter.export("BOOK", book)
    }

    const switchFavorite = async (book: Book, favorite: boolean) => {
        await retrieveHelper.setData(book.id, {favorite})
    }

    const deleteItem = async (book: Book) => {
        if(await messageBox.showYesNoMessage("warn", "确定要删除此画集吗？画集内的图像不会被删除。", "此操作不可撤回。")) {
            await retrieveHelper.deleteData(book.id)
        }
    }

    return {switchFavorite, deleteItem, openBookView, openInNewTab, openInNewWindow, exportItem}
}

export function useBookDetailContext() {
    const path = usePath<number>()
    const target = useBookDetailTarget(path)
    const listview = useBookDetailListView(path)
    const selector = useSelectedState({queryListview: listview.listview, keyOf: item => item.id})
    const paneState = useWindowDetailPaneState()
    const listviewController = useIllustViewController()
    const preview = installPreviewService()
    const inspect = installInspectContext({listview: listview.listview, paginationData: listview.paginationData, selector, preview})
    const operators = useImageDatasetOperators({
        listview: listview.listview, paginationData: listview.paginationData,
        listviewController, selector, inspect, preview,
        dataDrop: {dropInType: "book", path}
    })

    installIllustListviewContext({listview, selector, listviewController, book: target.data})

    useNavigationItem(target.data)

    useDocumentTitle(target.data)

    return {target, listview, selector, paneState, listviewController, operators, inspect}
}

function useBookDetailTarget(path: Ref<number>) {
    const router = useTabRoute()
    const message = useMessageBox()
    const dialog = useDialogService()

    const { data, setData, deleteData } = useFetchEndpoint({
        path,
        get: client => client.book.get,
        update: client => client.book.update,
        delete: client => client.book.delete,
        eventFilter: c => event => (event.eventType === "entity/book/updated" || event.eventType === "entity/book/deleted") && event.bookId === c.path,
        afterRetrieve: (path, data) => {
            if(path !== null && data === null) router.routeClose()
        }
    })

    const toggleFavorite = () => {
        setData({favorite: !data.value?.favorite}).finally()
    }

    const setTitle = async (title: string) => {
        return title === data.value?.title || await setData({ title })
    }

    const setDescription = async (description: string) => {
        return description === data.value?.description || await setData({ description })
    }

    const setScore = async (score: number | null) => {
        return score === data.value?.score || await setData({ score })
    }

    const deleteItem = async () => {
        if(await message.showYesNoMessage("warn", "确定要删除此项吗？", "此操作不可撤回。")) {
            await deleteData()
        }
    }

    const openMetaTagEditor = () => {
        dialog.metaTagEditor.editIdentity({type: "BOOK", id: path.value})
    }

    return {path, data, toggleFavorite, setTitle, setDescription, setScore, deleteItem, openMetaTagEditor}
}

function useBookDetailListView(path: Ref<number>) {
    return useListViewContext({
        filter: path,
        request: client => async (offset, limit, filter) => {
            if(filter === null) {
                return {ok: true, status: 200, data: {total: 0, result: []}}
            }
            return await client.book.images.get(filter, {offset, limit})
        },
        keyOf: item => item.id,
        eventFilter: {
            filter: ["entity/illust/updated", "entity/illust/deleted", "entity/book/images/changed"],
            operation({ event, refresh, updateKey, removeKey }) {
                if(event.eventType === "entity/illust/updated" && event.listUpdated) {
                    updateKey(event.illustId)
                }else if(event.eventType === "entity/illust/deleted") {
                    removeKey(event.illustId)
                }else if(event.eventType === "entity/book/images/changed" && event.bookId === path.value) {
                    refresh()
                }
            },
            request: client => async items => mapResponse(await client.illust.findByIds(items.map(i => i.id)), r => r.map(i => i !== null ? i : undefined))
        }
    })
}


export function useBookDetailPane() {
    const { selector } = useBookContext()

    const { data } = useFetchEndpoint({
        path: selector.selected,
        get: client => client.book.get,
        eventFilter: c => event => ((event.eventType === "entity/book/updated" && event.detailUpdated) || event.eventType === "entity/book/deleted") && event.bookId === c.path,
    })

    return {data}
}

export function useSideBarDetailInfo(data: Ref<DetailBook | null>) {
    const dialog = useDialogService()

    const { setData } = useRetrieveHelper({
        update: client => client.book.update
    })

    const setTitle = async (title: string) => {
        return title === data.value?.title || await setData(data.value!.id, { title })
    }

    const setDescription = async (description: string) => {
        return description === data.value?.description || await setData(data.value!.id, { description })
    }

    const setScore = async (score: number | null) => {
        return score === data.value?.score || await setData(data.value!.id, { score })
    }

    const setFavorite = async (favorite: boolean) => {
        return favorite === data.value?.favorite || await setData(data.value!.id, { favorite })
    }

    const openMetaTagEditor = () => {
        if(data.value !== null) {
            dialog.metaTagEditor.editIdentity({type: "BOOK", id: data.value.id})
        }
    }

    return {data, setTitle, setDescription, setScore, setFavorite, openMetaTagEditor}
}