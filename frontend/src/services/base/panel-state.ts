import { computed, nextTick, Ref, ref, watch } from "vue"
import { useLocalStorage } from "@/functions/app"
import { installation } from "@/utils/reactivity"

export type PanelId = "detail" | "entity" | "import" | "similar" | "staging" | "tasks"

export type EntityPanelKind = "collection" | "book"

export interface PagePanelSupport {
    detail: boolean
    entity: EntityPanelKind | null
}

const DETAIL_ROUTES = new Set([
    "Illust",
    "CollectionDetail",
    "PartitionDetail",
    "Book",
    "BookDetail",
    "Folder",
    "FolderDetail",
    "Import",
    "Trash",
    "StagingPost",
    "Tag",
    "SourceData",
    "FindSimilarDetail",
    "QuickFindDetail",
    "AssociateDetail",
])

const ENTITY_ROUTES: Record<string, EntityPanelKind> = {
    CollectionDetail: "collection",
    BookDetail: "book",
}

const PUBLIC_PANELS = new Set<PanelId>(["import", "similar", "staging", "tasks"])

export function getPagePanelSupport(routeName: string | undefined, params?: Record<string, any>): PagePanelSupport {
    if(routeName === undefined) {
        return {detail: false, entity: null}
    }
    if(routeName === "Setting") {
        const storageView = params?.storageView
        return {
            detail: params?.page === "SettingAppStorage" && (storageView === "block-list" || storageView === "block-detail"),
            entity: null,
        }
    }
    return {
        detail: DETAIL_ROUTES.has(routeName),
        entity: ENTITY_ROUTES[routeName] ?? null,
    }
}

const DEFAULT_WIDTH = 280
const MIN_WIDTH = 220
const MAX_WIDTH = 640
const INSPECT_DEFAULT_WIDTH = 400
const INSPECT_MAX_WIDTH = 1260

export const [installPanelState, usePanelState] = installation(function () {
    const storage = useLocalStorage<{open: boolean, active: PanelId, width: number}>("window-panel", () => ({
        open: false,
        active: "detail",
        width: DEFAULT_WIDTH,
    }), true)
    const inspectStorage = useLocalStorage<{width: number | null}>("window-panel-inspect", () => ({
        width: null,
    }), true)

    const preferredOpen = computed({
        get: () => storage.value.open,
        set: value => storage.value = {...storage.value, open: value},
    })
    const active = computed({
        get: () => storage.value.active,
        set: value => storage.value = {...storage.value, active: value},
    })
    const width = computed({
        get: () => storage.value.width,
        set: value => storage.value = {...storage.value, width: value},
    })
    const inspectActive = ref(false)
    const inspectClaims = new Set<symbol>()
    const inspectWidth = computed({
        get: () => inspectStorage.value.width ?? INSPECT_DEFAULT_WIDTH,
        set: value => inspectStorage.value = {width: value},
    })
    const displayWidth = computed(() => inspectActive.value ? inspectWidth.value : width.value)

    const pageSupport = ref<PagePanelSupport>({detail: false, entity: null})
    const instantLayout = ref(false)
    let instantLayoutToken = 0

    const markInstantLayout = () => {
        instantLayout.value = true
        const token = ++instantLayoutToken
        nextTick(() => {
            requestAnimationFrame(() => {
                if(token === instantLayoutToken) instantLayout.value = false
            })
        })
    }

    const isAvailable = (panel: PanelId) => {
        if(panel === "detail") return pageSupport.value.detail
        if(panel === "entity") return pageSupport.value.entity !== null
        return PUBLIC_PANELS.has(panel)
    }

    const visible = computed(() => preferredOpen.value && isAvailable(active.value))

    const setPageSupport = (support: PagePanelSupport) => {
        pageSupport.value = support
        reconcile()
        //切换标签或页面时，面板显隐和宽度变化都属于页面状态切换，不应走开关动画。
        markInstantLayout()
    }

    const reconcile = () => {
        if(!preferredOpen.value) return
        if(isAvailable(active.value)) return
        if(active.value === "entity" && pageSupport.value.detail) {
            active.value = "detail"
            return
        }
        if(active.value === "detail" && pageSupport.value.entity) {
            active.value = "entity"
        }
        // 当前页没有对应页面面板时，只暂时隐藏，保留全局打开记忆。
    }

    const openPanel = (panel: PanelId) => {
        if(!isAvailable(panel)) return
        active.value = panel
        preferredOpen.value = true
    }

    const closePanel = () => {
        preferredOpen.value = false
    }

    const togglePanel = (panel: PanelId) => {
        if(visible.value && active.value === panel) {
            closePanel()
        }else{
            openPanel(panel)
        }
    }

    const clampWidth = (value: number, maxWidth: number) => Math.min(maxWidth, Math.max(MIN_WIDTH, value))

    const setWidth = (value: number) => {
        if(inspectActive.value) {
            inspectWidth.value = clampWidth(value, INSPECT_MAX_WIDTH)
        }else{
            width.value = clampWidth(value, MAX_WIDTH)
        }
    }

    const defaultInspectClaim = Symbol()

    const setInspectClaim = (owner: symbol, active: boolean) => {
        if(active) inspectClaims.add(owner)
        else inspectClaims.delete(owner)
        const next = inspectClaims.size > 0
        if(next && !inspectActive.value && inspectStorage.value.width === null) {
            inspectWidth.value = clampWidth(Math.max(width.value, INSPECT_DEFAULT_WIDTH), INSPECT_MAX_WIDTH)
        }
        inspectActive.value = next
    }

    const setInspectActive = (active: boolean) => {
        setInspectClaim(defaultInspectClaim, active)
    }

    const restorePagePanel = () => {
        if(pageSupport.value.entity) {
            openPanel("entity")
        }else if(pageSupport.value.detail) {
            openPanel("detail")
        }
        // 目标页没有页面面板时，保持当前公共面板或暂时隐藏，不改写打开记忆。
    }

    watch(pageSupport, reconcile, {deep: true})

    return {
        open: visible,
        preferredOpen,
        active,
        width: displayWidth,
        instantLayout,
        browseWidth: width,
        inspectActive,
        pageSupport,
        defaultWidth: DEFAULT_WIDTH,
        inspectDefaultWidth: INSPECT_DEFAULT_WIDTH,
        minWidth: MIN_WIDTH,
        maxWidth: MAX_WIDTH,
        inspectMaxWidth: INSPECT_MAX_WIDTH,
        setPageSupport,
        isAvailable,
        openPanel,
        closePanel,
        togglePanel,
        setWidth,
        setInspectActive,
        setInspectClaim,
        restorePagePanel,
    }
})

export function useWindowDetailPaneState() {
    const panel = usePanelState()
    const visible = computed({
        get: () => panel.open.value && panel.active.value === "detail",
        set: value => {
            if(value) panel.openPanel("detail")
            else if(panel.active.value === "detail") panel.closePanel()
        },
    })
    return {visible}
}

export function useEntityPanelAutoSwitch(hasSelection: Ref<boolean>, active: Ref<boolean>) {
    const panel = usePanelState()

    const sync = () => {
        if(!active.value || !panel.preferredOpen.value) return
        if(panel.active.value !== "detail" && panel.active.value !== "entity") return
        if(hasSelection.value) panel.openPanel("detail")
        else if(panel.pageSupport.value.entity) panel.openPanel("entity")
    }

    watch(hasSelection, sync)
    watch(active, isActive => {
        if(isActive) sync()
    }, {immediate: true})
}
