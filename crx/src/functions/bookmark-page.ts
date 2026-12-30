export const BOOKMARK_MANAGER_PAGE = "bookmarks.html"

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
