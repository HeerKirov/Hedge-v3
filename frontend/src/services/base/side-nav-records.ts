import { reactive, Ref, toRaw, watch } from "vue"
import { MenuBadge } from "@/components/interaction"
import { AUTHOR_TYPE_ICONS, TOPIC_TYPE_ICONS } from "@/constants/entity"
import { AuthorType } from "@/functions/http-client/api/author"
import { TopicType } from "@/functions/http-client/api/topic"
import { useTabRoute } from "@/modules/browser"
import { installation } from "@/utils/reactivity"
import { mapAnyPathToString } from "@/utils/router"

const ROUTE_HISTORY_ICONS: {[routeName: string]: string} = {
    PartitionDetail: "calendar-alt",
    BookDetail: "clone",
    FolderDetail: "folder",
}

function iconFromRecord(routeName: string, rc: unknown): string | undefined {
    if(rc !== null && typeof rc === "object" && "type" in rc) {
        const type = (rc as {type: unknown}).type
        if(routeName === "AuthorDetail" && typeof type === "string" && type in AUTHOR_TYPE_ICONS) {
            return AUTHOR_TYPE_ICONS[type as AuthorType]
        }
        if(routeName === "TopicDetail" && typeof type === "string" && type in TOPIC_TYPE_ICONS) {
            return TOPIC_TYPE_ICONS[type as TopicType]
        }
    }
    return ROUTE_HISTORY_ICONS[routeName]
}

export interface NavigationRecord {
    id: string
    path: unknown
    label: string
    badge: MenuBadge
    icon?: string
}

export interface NavigationRecords {
    records: Readonly<{[routeName: string]: NavigationRecord[]}>
    excludes: {[routeName: string]: string[]}
    setRecord(options: {routeName: string, id: string, path: unknown, label: string, badge?: MenuBadge, icon?: string}): void
    clearRecord(routeName: string): void
}

export const [installNavigationRecords, useNavigationRecords] = installation(function (maxHistory: number = 12): NavigationRecords {
    const histories = reactive<{[routeName: string]: NavigationRecord[]}>({})
    const historiesBySort = <{[routeName: string]: NavigationRecord[]}>{}
    const excludes = reactive<{[routeName: string]: string[]}>({})

    const setRecord = (options: {routeName: string, id: string, path: unknown, label: string, badge?: MenuBadge, icon?: string}) => {
        const { routeName, id, path, label, badge, icon } = options

        if(excludes[routeName]?.includes(id)) return

        const history = histories[routeName] || (histories[routeName] = [])
        const historyBySort = historiesBySort[routeName] || (historiesBySort[routeName] = [])

        //如果该项是已存在的，那么更新此项的内容，同时将其在sort中的位置提到第一位
        for(const item of history) {
            if(item.id === id) {
                item.label = label
                item.badge = badge
                item.icon = icon
                const idx = historyBySort.indexOf(toRaw(item)) //查询时注意脱壳，history里的是代理对象
                if(idx >= 1) {
                    historyBySort.splice(idx, 1)
                    historyBySort.splice(0, 0, item)
                }
                return
            }
        }

        //如果此项不存在，那么尝试向列表头插入
        if(history.length >= maxHistory) {
            //已经超出限制大小的情况下，根据sort的排序，从末尾移除项
            const [removedItem] = historyBySort.splice(historyBySort.length - 1, 1)
            const idx = history.indexOf(removedItem)
            history.splice(idx, 1)
        }

        const newItem = {id, path, label, badge, icon}
        history.splice(0, 0, newItem)
        historyBySort.splice(0, 0, newItem)
    }

    const clearRecord = (routeName: string) => {
        histories[routeName] = []
        historiesBySort[routeName] = []
    }

    watch(() => excludes, excludes => {
        //当excludes发生更新时，从histories中排除exclude项
        for(const routeName of Object.keys(excludes)) {
            const exclude = excludes[routeName]
            if(exclude?.length) {
                const history = histories[routeName]
                const historyBySort = historiesBySort[routeName]
                if(history?.length) histories[routeName] = history.filter(i => !exclude.includes(i.id))
                if(historyBySort?.length) historiesBySort[routeName] = historyBySort.filter(i => !exclude.includes(i.id))
            }
        }
    }, {deep: true})

    return {records: histories, excludes, setRecord, clearRecord}
})

export function useNavigationItem(recordChanged: Ref<string | {label: string, badge?: MenuBadge} | {name: string, badge?: MenuBadge} | {title: string, badge?: MenuBadge} | {id: number, badge?: MenuBadge} | null | undefined> | (() => string | {label: string, badge?: MenuBadge} | {name: string, badge?: MenuBadge} | {title: string, badge?: MenuBadge} | {id: number, badge?: MenuBadge} | null | undefined)) {
    const router = useTabRoute()
    const { setRecord } = useNavigationRecords()

    function getRecordFromChanged(rc: string | {label: string, badge?: MenuBadge} | {name: string, badge?: MenuBadge} | {title: string, badge?: MenuBadge} | {id: number, badge?: MenuBadge} | null | undefined): {label: string, badge: MenuBadge, icon?: string} | undefined {
        if(rc !== null && rc !== undefined) {
            const icon = iconFromRecord(router.route.value.routeName, rc)
            if(typeof rc === "string") {
                return {label: rc, badge: undefined, icon}
            }else if(typeof rc === "object") {
                const label = (rc as {name: string}).name || (rc as {title: string}).title || (rc as {label: string}).label || (rc as {id: number}).id.toString()
                return {label, badge: rc.badge, icon}
            }
        }
        return undefined
    }

    watch(recordChanged, rc => {
        const r = getRecordFromChanged(rc)
        if(r !== undefined) setRecord({routeName: router.route.value.routeName, id: mapAnyPathToString(router.route.value.path), path: router.route.value.path, ...r})
    }, {immediate: true})
}