import { useEffect, useState, RefObject, useCallback, useRef } from "react"
import { storages } from "@/functions/storage"
import { BookmarkParent, BookmarkTreeNode } from "./bookmark"

export function useBookmarkPopupState(currentId: string | undefined, indexedRef: RefObject<Record<string, BookmarkTreeNode | undefined>>) {
    const stateRef = useRef<Record<string, "OPEN" | "CLOSED" | "TEMP_OPEN">>({})
    const loadedRef = useRef(false)
    const dirtyBeforeLoadRef = useRef(false)
    const [collapseState, setCollapseStateInternal] = useState<Record<string, "OPEN" | "CLOSED" | "TEMP_OPEN">>({})

    const persistCollapseState = useCallback(() => {
        storages.ui.bookmarkCollapseState(Object.entries(stateRef.current).filter(([_, value]) => value === "OPEN").map(([key]) => key))
    }, [])

    const setCollapseState = useCallback((id: string, value: boolean) => {
        stateRef.current[id] = value ? "OPEN" : "CLOSED"
        setCollapseStateInternal(v => ({...v, [id]: value ? "OPEN" : "CLOSED"}))
        // 初始折叠状态读回来之前不要写存储，否则会把已保存的展开项覆盖掉。
        if(loadedRef.current) {
            persistCollapseState()
        }else{
            dirtyBeforeLoadRef.current = true
        }
    }, [persistCollapseState])

    useEffect(() => {
        let cancelled = false
        const tempOpenIds: string[] = []
        if(currentId) {
            let node = indexedRef.current[currentId]
            while(node) {
                tempOpenIds.unshift(node.id)
                if(node.parentId) {
                    node = indexedRef.current[node.parentId]
                }else{
                    break
                }
            }
        }
        storages.ui.bookmarkCollapseState().then(storage => {
            if(cancelled) {
                return
            }
            const pending = stateRef.current
            stateRef.current = Object.fromEntries([
                ...storage.filter(id => id in indexedRef.current).map(id => [id, "OPEN"] as const),
                ...tempOpenIds.map(id => [id, "TEMP_OPEN"] as const),
                ...Object.entries(pending)
            ])
            loadedRef.current = true
            setCollapseStateInternal(stateRef.current)
            if(dirtyBeforeLoadRef.current) {
                persistCollapseState()
            }
        }).catch(error => {
            console.error("error loading bookmark collapse state", error)
        })
        return () => {
            cancelled = true
        }
    }, [])

    return {collapseState, setCollapseState}
}

export function useBookmarkRecentFolders() {
    const [recentFolders, setRecentFoldersInternal] = useState<BookmarkParent[]>([])

    const pushRecentFolder = useCallback(async (folder: BookmarkParent) => {
        const storage = await storages.ui.bookmarkRecentFolders()
        const newValue = [folder.id, ...storage.filter(f => f !== folder.id).slice(0, MAX_RECENT_FOLDERS - 1)]
        await storages.ui.bookmarkRecentFolders(newValue)
        const bookmarks = await chrome.bookmarks.get(newValue as [string, ...string[]])
        setRecentFoldersInternal(bookmarks.map(bookmark => ({id: bookmark.id, title: bookmark.title})))
    }, [])

    useEffect(() => {
        storages.ui.bookmarkRecentFolders().then(async storage => {
            if(storage.length > 0) {
                const bookmarks = await chrome.bookmarks.get(storage as [string, ...string[]])
                setRecentFoldersInternal(bookmarks.map(bookmark => ({id: bookmark.id, title: bookmark.title})))
            }else{
                setRecentFoldersInternal([])
            }
        })
    }, [])

    return {recentFolders, pushRecentFolder}
}

const MAX_RECENT_FOLDERS = 5
