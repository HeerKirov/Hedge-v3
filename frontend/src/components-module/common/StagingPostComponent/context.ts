import { usePostFetchHelper } from "@/functions/fetch"
import { mapResponse } from "@/functions/http-client"
import { isBrowserEnvironment, useBrowserTabs } from "@/modules/browser"
import { useListViewContext } from "@/services/base/list-view-context"

export function useDataContext() {
    const browserTabs = isBrowserEnvironment() ? useBrowserTabs() : undefined
    const fetchUpdate = usePostFetchHelper(client => client.stagingPost.update)

    const isBrowserEnv = browserTabs !== undefined

    const listview = useListViewContext({
        request: client => (offset, limit) => client.stagingPost.list({offset, limit}),
        keyOf: item => item.id,
        eventFilter: {
            filter: ["entity/illust/updated", "entity/illust/deleted", "app/staging-post/changed"],
            operation({ event, refresh, updateKey, removeKey }) {
                if(event.eventType === "entity/illust/updated" && event.illustType === "IMAGE" && event.listUpdated) {
                    updateKey(event.illustId)
                }else if(event.eventType === "entity/illust/deleted" && event.illustType === "IMAGE") {
                    removeKey(event.illustId)
                }else if(event.eventType === "app/staging-post/changed" && (event.added.length || event.deleted.length)) {
                    refresh()
                }
            },
            request: client => async items => mapResponse(await client.illust.findByIds(items.map(i => i.id)), r => r.map(i => i !== null ? i : undefined))
        }
    })

    const clear = () => {
        fetchUpdate({action: "CLEAR"}).finally()
    }

    const openDetailView = () => {
        browserTabs?.newTab({routeName: "StagingPost"})
    }
    
    return {listview, isBrowserEnv, clear, openDetailView}
}
