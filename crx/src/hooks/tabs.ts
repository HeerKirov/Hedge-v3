import { useAsyncLoading } from "@/utils/reactivity"
import { useEffect, useRef, useState } from "react"

export interface TabState {
    status: `${chrome.tabs.TabStatus}`
    tabId: number | undefined
    url: string | undefined
    urlWithoutHash: string | undefined
    windowId: number | undefined
}

interface TabStateWithTitle extends TabState {
    title: string | undefined
}

/**
 * 获取当前激活的标签页状态。该状态会响应onActivated和onUpdated事件，进行动态改变。
 */
export function useTabState() {
    const windowIdRef = useRef<number | undefined>(undefined)
    const [tabState, setTabState] = useState<TabState>({status: "unloaded", tabId: undefined, url: undefined, urlWithoutHash: undefined, windowId: undefined})

    useEffect(() => {
        chrome.windows.getCurrent().then(window => windowIdRef.current = window.id)
    }, [])

    useEffect(() => {
        chrome.tabs.query({currentWindow: true, active: true}).then(tabs => {
            if(tabs.length > 0 && tabs[0].id && tabs[0].id !== chrome.tabs.TAB_ID_NONE) {
                setTabState({status: tabs[0].status ?? "unloaded", tabId: tabs[0].id, url: tabs[0].url, urlWithoutHash: getUrlWithoutHash(tabs[0].url), windowId: tabs[0].windowId})
            }
        }).catch(e => console.error(e))

        const activatedEventHandler = (activeInfo: chrome.tabs.OnActivatedInfo) => {
            if(activeInfo.windowId === windowIdRef.current) {
                chrome.tabs.get(activeInfo.tabId).then((tab) => {
                    setTabState({status: tab.status ?? "unloaded", tabId: tab.id, url: tab.url, urlWithoutHash: getUrlWithoutHash(tab.url), windowId: windowIdRef.current})
                }).catch(e => console.error(e))
            }
        }

        const updatedEventHandler = (tabId: number, changeInfo: chrome.tabs.OnUpdatedInfo, tab: chrome.tabs.Tab) => {
            if((changeInfo.url || changeInfo.status) && tab.windowId === windowIdRef.current && tab.active && tabId !== chrome.tabs.TAB_ID_NONE) {
                setTabState(prev => applyTabUpdate(prev, tabId, tab))
            }
        }

        chrome.tabs.onActivated.addListener(activatedEventHandler)
        chrome.tabs.onUpdated.addListener(updatedEventHandler)
        
        return () => {
            chrome.tabs.onActivated.removeListener(activatedEventHandler)
            chrome.tabs.onUpdated.removeListener(updatedEventHandler)
        }
    }, [])

    return tabState
}

/**
 * 获取当前标签页的状态。该获取是一次性的，一旦加载完毕就不会再更改。
 */
export function useTabStateOnce() {
    const [tabState] = useAsyncLoading<TabStateWithTitle>({
        default: {status: "unloaded", tabId: undefined, url: undefined, urlWithoutHash: undefined, windowId: undefined, title: undefined},
        call: getTabStateWithTitle
    })

    return tabState
}

/**
 * 查询标签页状态。
 */
export async function getTabStateWithTitle(): Promise<TabStateWithTitle> {
    const tabs = await chrome.tabs.query({currentWindow: true, active: true})
    if(tabs.length > 0 && tabs[0].id && tabs[0].id !== chrome.tabs.TAB_ID_NONE) {
        return {status: tabs[0].status ?? "unloaded", tabId: tabs[0].id, url: tabs[0].url, urlWithoutHash: getUrlWithoutHash(tabs[0].url), windowId: tabs[0].windowId, title: tabs[0].title} as const
    }
    return {status: "unloaded", tabId: undefined, url: undefined, urlWithoutHash: undefined, windowId: undefined, title: undefined} as const
}

function getUrlWithoutHash(url: string | undefined): string | undefined {
    if(url === undefined) {
        return undefined
    }
    try {
        const parsedUrl = new URL(url)
        parsedUrl.hash = ""
        return parsedUrl.toString()
    } catch {
        return url
    }
}

/**
 * 把标签页更新写进当前状态。
 * Chromium 在仅 hash 变化时仍会把 status 标成 loading 再 complete。
 * 这种情况下只更新完整 URL，保持原来的加载状态，避免侧边栏重新解析。
 */
function applyTabUpdate(prev: TabState, tabId: number, tab: chrome.tabs.Tab): TabState {
    const url = tab.url
    const urlWithoutHash = getUrlWithoutHash(url)
    const hashOnlyChange = prev.tabId === tabId
        && prev.urlWithoutHash !== undefined
        && urlWithoutHash === prev.urlWithoutHash
        && url !== undefined
        && prev.url !== url

    if(hashOnlyChange) {
        return {...prev, url, urlWithoutHash}
    }

    return {status: tab.status ?? "unloaded", tabId, url, urlWithoutHash, windowId: tab.windowId ?? prev.windowId}
}
