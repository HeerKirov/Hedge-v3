import { computed, ref, watch } from "vue"
import { useRoute } from "vue-router"
import { flatResponse, mapResponse } from "@/functions/http-client"
import { useFetchListEndpoint, useFetchSinglePathEndpoint } from "@/functions/fetch"
import { Illust } from "@/functions/http-client/api/illust"

export function parsePreviewQuery(query: Record<string, unknown>) {
    const rawIds = query["imageIds"]
    const rawIndex = query["focusIndex"]
    let imageIds: number[] = []
    if(typeof rawIds === "string" && rawIds.length > 0) {
        try {
            const parsed = JSON.parse(window.atob(rawIds))
            if(Array.isArray(parsed)) imageIds = parsed.filter((id): id is number => typeof id === "number")
        }catch{
            imageIds = []
        }
    }
    const focusIndex = typeof rawIndex === "string" && rawIndex.length > 0 ? parseInt(rawIndex) : 0
    return {imageIds, focusIndex: Number.isFinite(focusIndex) ? focusIndex : 0}
}

export function usePreviewWindowContext() {
    const route = useRoute()
    const { imageIds, focusIndex } = parsePreviewQuery(route.query as Record<string, unknown>)
    const paths = ref(imageIds)
    const currentIndex = ref(Math.max(0, focusIndex))
    const collectionIndex = ref(0)
    const collectionDirection = ref<"first" | "last">("first")
    const zoomEnabled = ref(true)
    const zoomValue = ref(100)

    const { loading, data: list } = useFetchListEndpoint({
        paths,
        list: client => client.illust.findByIds,
        get: client => client.illust.getSimple,
        eventFilter: {
            filter: ["entity/illust/updated", "entity/illust/deleted"],
            operation({ update, event }) {
                if(event.eventType === "entity/illust/updated" && event.listUpdated) {
                    update(i => i.id === event.illustId)
                }else if(event.eventType === "entity/illust/deleted") {
                    paths.value = paths.value.filter(path => path !== event.illustId)
                }
            }
        }
    })

    const items = computed(() => (list.value ?? []).filter((item): item is Illust => item !== null))
    const currentItem = computed(() => items.value[currentIndex.value] ?? null)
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

    const displayItem = computed(() => {
        if(currentItem.value === null) return null
        if(currentItem.value.type === "COLLECTION") {
            return collectionChildren.value[collectionIndex.value] ?? currentItem.value
        }
        return currentItem.value
    })

    const displayFile = computed(() => displayItem.value?.filePath.original ?? null)

    const metrics = computed(() => ({
        current: items.value.length > 0 ? currentIndex.value + 1 : 0,
        total: items.value.length
    }))

    const subMetrics = computed(() => {
        if(currentItem.value?.type !== "COLLECTION" || collectionChildren.value.length <= 0) return null
        return {current: collectionIndex.value + 1, total: collectionChildren.value.length}
    })

    const clampIndex = () => {
        if(items.value.length <= 0) {
            currentIndex.value = 0
            return
        }
        if(currentIndex.value >= items.value.length) currentIndex.value = items.value.length - 1
        if(currentIndex.value < 0) currentIndex.value = 0
    }

    watch(items, () => clampIndex(), {immediate: true})

    watch(currentIndex, (index, oldIndex) => {
        if(oldIndex === undefined || index === oldIndex) return
        const count = items.value.length
        if(count > 0 && index === 0 && oldIndex >= count - 1) {
            collectionDirection.value = "first"
        }else if(count > 0 && index === count - 1 && oldIndex <= 0) {
            collectionDirection.value = "last"
        }else if(index > oldIndex) {
            collectionDirection.value = "first"
        }else{
            collectionDirection.value = "last"
        }
        collectionIndex.value = collectionDirection.value === "last" ? Number.MAX_SAFE_INTEGER : 0
        zoomValue.value = 100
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

    const selectIndex = (index: number, direction: "first" | "last" = "first") => {
        const count = items.value.length
        if(count <= 0) return
        collectionDirection.value = direction
        currentIndex.value = ((index % count) + count) % count
    }

    const prev = (skipCollection: boolean = false) => {
        if(!skipCollection && currentItem.value?.type === "COLLECTION" && collectionIndex.value > 0) {
            collectionIndex.value -= 1
            return
        }
        selectIndex(currentIndex.value - 1, "last")
    }

    const next = (skipCollection: boolean = false) => {
        if(!skipCollection && currentItem.value?.type === "COLLECTION" && collectionChildren.value.length > 0 && collectionIndex.value < collectionChildren.value.length - 1) {
            collectionIndex.value += 1
            return
        }
        selectIndex(currentIndex.value + 1, "first")
    }

    const jump = (delta: number) => {
        selectIndex(currentIndex.value + delta, delta < 0 ? "last" : "first")
    }

    watch([metrics, subMetrics], ([metrics, subMetrics]) => {
        document.title = subMetrics ? `${metrics.current} / ${metrics.total} · ${subMetrics.current} / ${subMetrics.total}` : `${metrics.current} / ${metrics.total}`
    }, {immediate: true})

    return {
        loading,
        collectionLoading,
        displayFile,
        metrics,
        subMetrics,
        zoomEnabled,
        zoomValue,
        prev,
        next,
        jump
    }
}
