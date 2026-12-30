export const BOOKMARK_MANAGER_PAGE = "bookmarks.html"

export interface BookmarkManagerLocation {
    folderId: string | undefined
    query: string
}

/**
 * 从地址 hash 读取管理页的所在目录和搜索内容。
 */
export function readBookmarkManagerLocation(hash: string = window.location.hash): BookmarkManagerLocation {
    const raw = hash.startsWith("#") ? hash.slice(1) : hash
    const params = new URLSearchParams(raw)
    const folderId = params.get("folder")
    return {
        folderId: folderId ? folderId : undefined,
        query: params.get("q") ?? ""
    }
}

/**
 * 生成管理页 hash。目录和搜索都空时返回空字符串。
 */
export function buildBookmarkManagerHash(location: BookmarkManagerLocation): string {
    const params = new URLSearchParams()
    if(location.folderId) {
        params.set("folder", location.folderId)
    }
    if(location.query !== "") {
        params.set("q", location.query)
    }
    const text = params.toString()
    return text ? `#${text}` : ""
}

/**
 * 把所在目录和搜索写入地址。push 会留下一条可供后退的记录。
 */
export function writeBookmarkManagerLocation(location: BookmarkManagerLocation, mode: "push" | "replace") {
    const hash = buildBookmarkManagerHash(location)
    if(hash === window.location.hash || (hash === "" && window.location.hash === "")) {
        return
    }
    const url = `${window.location.pathname}${window.location.search}${hash}`
    if(mode === "push") {
        history.pushState(null, "", url)
    }else{
        history.replaceState(null, "", url)
    }
}

/**
 * 打开独立的书签管理页。若已经打开，则聚焦到已有标签页。
 */
export async function openBookmarkManagerPage() {
    const url = chrome.runtime.getURL(BOOKMARK_MANAGER_PAGE)
    const tabs = await chrome.tabs.query({})
    const existing = tabs.find(tab => tab.url === url || tab.url?.startsWith(`${url}?`) || tab.url?.startsWith(`${url}#`))
    if(existing?.id !== undefined) {
        await chrome.tabs.update(existing.id, {active: true})
        if(existing.windowId !== undefined) {
            await chrome.windows.update(existing.windowId, {focused: true})
        }
        return
    }
    await chrome.tabs.create({url})
}

/**
 * 打开书签对应的页面。若当前窗口已有相同URL的标签页，则切换过去。
 */
export async function openBookmarkUrl(url: string) {
    const tabs = await chrome.tabs.query({currentWindow: true})
    const existing = tabs.find(tab => tab.url === url)
    if(existing?.id !== undefined) {
        await chrome.tabs.update(existing.id, {active: true})
        return
    }
    await chrome.tabs.create({url})
}
