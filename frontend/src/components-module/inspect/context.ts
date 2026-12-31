import { computed, nextTick, onUnmounted, ref, shallowRef, watch } from "vue"
import { flatResponse, mapResponse } from "@/functions/http-client"
import { PaginationDataView, QueryListview, useFetchSinglePathEndpoint } from "@/functions/fetch"
import { CommonIllust, Illust } from "@/functions/http-client/api/illust"
import { SelectedState } from "@/services/base/selected-state"
import { usePanelState, useWindowDetailPaneState } from "@/services/base/panel-state"
import { PreviewService, usePreviewService } from "@/components-module/preview"
import { useCurrentTab } from "@/modules/browser"
import { installationNullable } from "@/utils/reactivity"
import { useListeningEvent } from "@/utils/emitter"

export interface InspectContextOptions<T extends CommonIllust> {
    listview: QueryListview<T, number>
    paginationData: PaginationDataView<T>
    selector: SelectedState<number>
    preview?: PreviewService
}

function createInspectContext<T extends CommonIllust>(options: InspectContextOptions<T>) {
    const { listview, paginationData, selector } = options
    const panel = usePanelState()
    const paneState = useWindowDetailPaneState()
    const preview = options.preview ?? usePreviewService()
    const tab = useCurrentTab()

    const active = ref(false)
    const currentIndex = ref<number | null>(null)
    const currentItem = shallowRef<T | null>(null)
    const collectionIndex = ref(0)
    const collectionDirection = ref<"first" | "last">("first")
    const zoomEnabled = ref(true)
    const zoomValue = ref(100)

    const collectionId = computed(() => currentItem.value?.type === "COLLECTION" ? currentItem.value.id : null)

    const { data: collectionItems, loading: collectionLoading } = useFetchSinglePathEndpoint({
        path: collectionId,
        list: client => async (path: number) => mapResponse(await client.illust.collection.images.get(path, {}), r => r.result),
        eventFilter: {
            filter: ["entity/illust/updated", "entity/illust/deleted"],
            operation({ remove, update, event }) {
                if(event.eventType === "entity/illust/updated" && event.illustType === "IMAGE") {
                    update(i => i.id === event.illustId)
                }else if(event.eventType === "entity/illust/deleted" && event.illustType === "IMAGE") {
                    remove(i => i.id === event.illustId)
                }
            },
            request: client => async items => flatResponse(await Promise.all(items.map(i => client.illust.getSimple(i.id))))
        }
    })

    const collectionChildren = computed(() => (collectionItems.value ?? []).filter((item): item is Illust => item !== null))

    const displayItem = computed<CommonIllust | Illust | null>(() => {
        if(currentItem.value === null) return null
        if(currentItem.value.type === "COLLECTION") {
            return collectionChildren.value[collectionIndex.value] ?? currentItem.value
        }
        return currentItem.value
    })

    const displayId = computed(() => displayItem.value?.id ?? null)
    const displayFile = computed(() => displayItem.value?.filePath.original ?? null)

    const metrics = computed(() => ({
        current: currentIndex.value !== null ? currentIndex.value + 1 : 0,
        total: paginationData.state.value?.total ?? listview.proxy.sync.count() ?? 0
    }))

    const subMetrics = computed(() => {
        if(currentItem.value?.type !== "COLLECTION" || collectionChildren.value.length <= 0) return null
        return {current: collectionIndex.value + 1, total: collectionChildren.value.length}
    })

    const gridDocked = ref(false)
    const gridHost = shallowRef<HTMLElement | null>(null)
    const gridNavActive = computed(() => active.value && paneState.visible.value)
    const setGridDocked = (value: boolean) => {
        gridDocked.value = value
    }
    const setGridHost = (el: HTMLElement | null) => {
        gridHost.value = el
    }

    const selectedNavActive = computed(() => active.value && selector.selected.value.length > 1)
    const selectionFocus = ref<"batch" | "item">("item")
    const batchFocusActive = computed(() => selectedNavActive.value && selectionFocus.value === "batch")
    const itemFocusActive = computed(() => active.value && !batchFocusActive.value)
    const focusBatch = () => {
        selectionFocus.value = selector.selected.value.length > 1 ? "batch" : "item"
    }
    const focusItem = () => {
        selectionFocus.value = "item"
    }

    const columnNum = computed(() => inspectColumnNum(panel.width.value))

    const selectionMetrics = computed(() => {
        if(selector.selected.value.length <= 1 || currentItem.value === null) return null
        const selected = selector.selected.value
        const indexes = selector.selectedIndex.value
        const pairs = selected.map((id, i) => ({id, index: indexes[i]}))
        const currentId = currentItem.value.id
        if(pairs.some(pair => pair.index === undefined)) {
            const pos = selected.indexOf(currentId)
            return pos >= 0 ? {current: pos + 1, total: selected.length} : null
        }
        pairs.sort((a, b) => a.index! - b.index!)
        const pos = pairs.findIndex(pair => pair.id === currentId)
        return pos >= 0 ? {current: pos + 1, total: pairs.length} : null
    })

    const inspectClaim = Symbol()
    const syncPanelFlag = () => {
        const tabActive = tab?.active.value ?? true
        panel.setInspectClaim(inspectClaim, tabActive && active.value)
    }

    const resolveItem = async (id: number): Promise<{item: T, index: number} | null> => {
        let index = listview.proxy.sync.findByKey(id)
        if(index === undefined) index = await listview.proxy.findByKey(id)
        if(index === undefined) return null
        const item = listview.proxy.sync.retrieve(index) ?? await listview.proxy.queryOne(index)
        return item !== null && item !== undefined ? {item, index} : null
    }

    const resolveIndex = async (index: number): Promise<T | null> => {
        return listview.proxy.sync.retrieve(index) ?? await listview.proxy.queryOne(index)
    }

    const refreshCurrent = async () => {
        const id = selector.lastSelected.value ?? selector.selected.value[selector.selected.value.length - 1] ?? null
        if(id === null) {
            currentIndex.value = null
            currentItem.value = null
            return
        }
        const resolved = await resolveItem(id)
        if((selector.lastSelected.value ?? selector.selected.value[selector.selected.value.length - 1] ?? null) !== id) return
        if(resolved === null) {
            currentIndex.value = null
            currentItem.value = null
            return
        }
        currentIndex.value = resolved.index
        currentItem.value = resolved.item
    }

    let recoveringCurrent = false

    const recoverCurrent = async () => {
        if(recoveringCurrent) return
        recoveringCurrent = true
        try {
            const fallbackIndex = currentIndex.value
            await refreshCurrent()
            if(!active.value || currentItem.value !== null) return
            // 集合详情删除后会整表刷新，短暂查不到当前项时再试一次，避免误判为已删除。
            await nextTick()
            await refreshCurrent()
            if(!active.value || currentItem.value !== null) return
            const count = listview.proxy.sync.count() ?? await listview.proxy.count()
            if(count <= 0) {
                exit()
                return
            }
            await selectIndex(Math.min(fallbackIndex ?? 0, count - 1))
            await revealCurrent()
        } finally {
            recoveringCurrent = false
        }
    }

    let holdCollectionDirection = false

    const commitCurrent = (item: T, index: number, direction: "first" | "last") => {
        holdCollectionDirection = true
        collectionDirection.value = direction
        paginationData.navigateTo(index)
        currentIndex.value = index
        currentItem.value = item
        collectionIndex.value = direction === "last" ? Number.MAX_SAFE_INTEGER : 0
        holdCollectionDirection = false
    }

    const selectIndex = async (index: number, direction: "first" | "last" = "first") => {
        const count = listview.proxy.sync.count() ?? await listview.proxy.count()
        if(count <= 0) return
        const nextIndex = ((index % count) + count) % count
        const item = await resolveIndex(nextIndex)
        if(item === null) return
        selector.update([item.id], item.id)
        focusItem()
        commitCurrent(item, nextIndex, direction)
    }

    const resolveSelectedSequence = async () => {
        const entries: {id: number, index: number, item: T}[] = []
        for(const id of selector.selected.value) {
            const resolved = await resolveItem(id)
            if(resolved !== null) entries.push({id, index: resolved.index, item: resolved.item})
        }
        entries.sort((a, b) => a.index - b.index)
        return entries
    }

    const selectSelectedDelta = async (delta: number, direction: "first" | "last") => {
        const entries = await resolveSelectedSequence()
        if(entries.length <= 1) {
            if(currentIndex.value !== null) await selectIndex(currentIndex.value + delta, direction)
            return
        }
        const currentId = currentItem.value?.id ?? selector.lastSelected.value
        const pos = currentId !== null ? entries.findIndex(entry => entry.id === currentId) : -1
        let nextPos: number
        if(pos >= 0) {
            nextPos = ((pos + delta) % entries.length + entries.length) % entries.length
        }else{
            const current = currentIndex.value
            if(delta >= 0) {
                const found = current !== null ? entries.findIndex(entry => entry.index > current) : 0
                nextPos = found >= 0 ? found : 0
            }else{
                let found = -1
                if(current !== null) {
                    for(let i = entries.length - 1; i >= 0; --i) {
                        if(entries[i].index < current) {
                            found = i
                            break
                        }
                    }
                }
                nextPos = found >= 0 ? found : entries.length - 1
            }
            if(Math.abs(delta) > 1) {
                const extra = delta > 0 ? delta - 1 : delta + 1
                nextPos = ((nextPos + extra) % entries.length + entries.length) % entries.length
            }
        }
        const next = entries[nextPos]
        selector.update(selector.selected.value.slice(), next.id)
        focusItem()
        commitCurrent(next.item, next.index, direction)
    }

    const ensureSelection = async () => {
        if(selector.lastSelected.value !== null || selector.selected.value.length > 0) {
            await refreshCurrent()
            return currentItem.value !== null
        }
        const count = listview.proxy.sync.count() ?? await listview.proxy.count()
        if(count <= 0) return false
        const offset = paginationData.state.value?.offset ?? 0
        await selectIndex(Math.min(offset, count - 1))
        return currentItem.value !== null
    }

    const enter = async (illustId?: number) => {
        preview.close()
        if(illustId !== undefined && selector.lastSelected.value !== illustId) {
            if(selector.selected.value.includes(illustId)) {
                selector.update(selector.selected.value, illustId)
            }else{
                selector.update([illustId], illustId)
            }
        }
        if(!await ensureSelection()) return
        if(panel.open.value && panel.active.value !== "detail" && panel.isAvailable("detail")) {
            panel.openPanel("detail")
        }
        zoomValue.value = 100
        collectionDirection.value = "first"
        collectionIndex.value = 0
        if(illustId !== undefined || selector.selected.value.length <= 1) focusItem()
        else focusBatch()
        active.value = true
        syncPanelFlag()
    }

    const exit = () => {
        if(!active.value) return
        gridDocked.value = false
        active.value = false
        syncPanelFlag()
    }

    const revealCurrent = async () => {
        const index = currentIndex.value
        if(index === null) return
        await nextTick()
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        if(currentIndex.value !== null) paginationData.navigateTo(currentIndex.value)
    }

    const toggle = () => {
        if(active.value) exit()
        else enter().finally()
    }

    const setCollectionIndex = (index: number) => {
        if(index >= 0 && index < collectionChildren.value.length) {
            collectionIndex.value = index
        }
    }

    const prevCollectionOrItem = (skipCollection: boolean = false) => {
        if(!skipCollection && currentItem.value?.type === "COLLECTION" && collectionIndex.value > 0) {
            collectionIndex.value -= 1
            return
        }
        if(currentIndex.value === null) return
        collectionDirection.value = "last"
        if(selector.selected.value.length > 1) selectSelectedDelta(-1, "last").finally()
        else selectIndex(currentIndex.value - 1, "last").finally()
    }

    const nextCollectionOrItem = (skipCollection: boolean = false) => {
        if(!skipCollection && currentItem.value?.type === "COLLECTION" && collectionChildren.value.length > 0 && collectionIndex.value < collectionChildren.value.length - 1) {
            collectionIndex.value += 1
            return
        }
        if(currentIndex.value === null) return
        collectionDirection.value = "first"
        if(selector.selected.value.length > 1) selectSelectedDelta(1, "first").finally()
        else selectIndex(currentIndex.value + 1, "first").finally()
    }

    const jumpItems = (delta: number) => {
        if(currentIndex.value === null) return
        const direction = delta < 0 ? "last" : "first"
        if(selector.selected.value.length > 1) selectSelectedDelta(delta, direction).finally()
        else selectIndex(currentIndex.value + delta, direction).finally()
    }

    watch(() => selector.selected.value.length, length => {
        if(length <= 1) focusItem()
    })

    watch(() => [selector.lastSelected.value, selector.selected.value] as const, () => {
        if(active.value) recoverCurrent().finally()
    })

    watch(currentIndex, (index, oldIndex) => {
        if(holdCollectionDirection || index === null || oldIndex === null || index === oldIndex) return
        const count = listview.proxy.sync.count() ?? 0
        if(count > 0 && index === 0 && oldIndex >= count - 1) {
            collectionDirection.value = "first"
        }else if(count > 0 && index === count - 1 && oldIndex <= 0) {
            collectionDirection.value = "last"
        }else if(index > oldIndex) {
            collectionDirection.value = "first"
        }else{
            collectionDirection.value = "last"
        }
    })

    watch(currentItem, (item, oldItem) => {
        if(item?.id !== oldItem?.id) {
            collectionIndex.value = collectionDirection.value === "last" ? Math.max(0, collectionChildren.value.length - 1) : 0
        }
    })

    watch(collectionChildren, children => {
        if(children.length <= 0) {
            collectionIndex.value = 0
        }else if(collectionDirection.value === "last") {
            collectionIndex.value = children.length - 1
        }else if(collectionIndex.value >= children.length) {
            collectionIndex.value = children.length - 1
        }
    })

    watch(() => paneState.visible.value, visible => {
        // 当前页开关详情面板时，网格会在侧栏和列表区之间搬动，需要重新定位当前项。
        // 切到其他标签导致的面板显隐不走这里，侧栏网格会保持原来的滚动位置。
        if(active.value && (tab?.active.value ?? true) && !visible) revealCurrent().finally()
    })

    watch([active, () => tab?.active.value ?? true, () => panel.open.value, () => panel.active.value], ([isActive, tabActive, panelOpen, panelActive]) => {
        // 检视依赖详情面板承载侧栏网格。集合详情在选择短暂清空时会切到实体面板，需要拉回来。
        if(isActive && tabActive && panelOpen && panelActive === "entity" && panel.isAvailable("detail")) {
            panel.openPanel("detail")
        }
    })

    watch(() => paginationData.state.value?.total, total => {
        if(active.value && total !== undefined && total <= 0) exit()
    })

    watch(() => tab?.active.value, syncPanelFlag, {immediate: true})
    watch(active, syncPanelFlag)

    useListeningEvent(listview.modifiedEvent, () => {
        if(active.value) recoverCurrent().finally()
    })

    onUnmounted(() => {
        if(active.value) active.value = false
        panel.setInspectClaim(inspectClaim, false)
    })

    return {
        active,
        currentIndex,
        currentItem,
        collectionId,
        collectionChildren,
        collectionIndex,
        collectionLoading,
        displayItem,
        displayId,
        displayFile,
        metrics,
        subMetrics,
        selectionMetrics,
        gridDocked,
        gridHost,
        gridNavActive,
        selectedNavActive,
        batchFocusActive,
        itemFocusActive,
        focusBatch,
        focusItem,
        setGridDocked,
        setGridHost,
        columnNum,
        zoomEnabled,
        zoomValue,
        enter,
        exit,
        toggle,
        setCollectionIndex,
        prevCollectionOrItem,
        nextCollectionOrItem,
        jumpItems,
        refreshCurrent,
        revealCurrent
    }
}

export type InspectContext = ReturnType<typeof createInspectContext>

export const [installInspectContext, useInspectContextNullable] = installationNullable(createInspectContext)

export function useInspectContext(): InspectContext {
    const context = useInspectContextNullable()
    if(context === undefined) {
        throw new Error("Inspect context is not installed.")
    }
    return context
}

export function inspectColumnNum(width: number) {
    if(width < 300) return 2
    if(width < 420) return 3
    if(width < 900) return 4
    if(width < 1080) return 5
    if(width < 1260) return 6
    return 7
}
