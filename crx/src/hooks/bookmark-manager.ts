import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { BookmarkTreeNode } from "@/hooks/bookmark"

export interface BookmarkManagerNode {
    id: string
    title: string
    parentId: string | undefined
    index: number | undefined
    url: string | undefined
    dateAdded: Date | undefined
    dateLastUsed: Date | undefined
    unmodifiable: boolean
    permanent: boolean
    children: BookmarkManagerNode[]
}

export interface BookmarkManagerIndex {
    [id: string]: BookmarkManagerNode | undefined
}

/**
 * 加载完整书签树，并在书签变化时刷新。管理页需要同时看到目录和书签。
 */
export function useBookmarkManagerTree() {
    const indexedRef = useRef<BookmarkManagerIndex>({})
    const [roots, setRoots] = useState<BookmarkManagerNode[]>([])
    const [ready, setReady] = useState(false)
    const reloadTimerRef = useRef<number | undefined>(undefined)
    const importingRef = useRef(false)

    const reload = useCallback(async () => {
        const tree = await chrome.bookmarks.getTree()
        const indexed: BookmarkManagerIndex = {}
        const nextRoots = (tree[0]?.children ?? []).map(node => convertNode(node, indexed))
        indexedRef.current = indexed
        setRoots(nextRoots)
        setReady(true)
    }, [])

    const scheduleReload = useCallback(() => {
        if(importingRef.current) {
            return
        }
        if(reloadTimerRef.current !== undefined) {
            window.clearTimeout(reloadTimerRef.current)
        }
        reloadTimerRef.current = window.setTimeout(() => {
            reloadTimerRef.current = undefined
            reload().catch(error => console.error("[useBookmarkManagerTree] reload failed", error))
        }, 40)
    }, [reload])

    useEffect(() => {
        reload().catch(error => console.error("[useBookmarkManagerTree] initial load failed", error))

        const importBegan = () => {
            importingRef.current = true
        }
        const importEnded = () => {
            importingRef.current = false
            scheduleReload()
        }

        chrome.bookmarks.onCreated.addListener(scheduleReload)
        chrome.bookmarks.onChanged.addListener(scheduleReload)
        chrome.bookmarks.onMoved.addListener(scheduleReload)
        chrome.bookmarks.onRemoved.addListener(scheduleReload)
        chrome.bookmarks.onChildrenReordered.addListener(scheduleReload)
        chrome.bookmarks.onImportBegan.addListener(importBegan)
        chrome.bookmarks.onImportEnded.addListener(importEnded)

        return () => {
            if(reloadTimerRef.current !== undefined) {
                window.clearTimeout(reloadTimerRef.current)
            }
            chrome.bookmarks.onCreated.removeListener(scheduleReload)
            chrome.bookmarks.onChanged.removeListener(scheduleReload)
            chrome.bookmarks.onMoved.removeListener(scheduleReload)
            chrome.bookmarks.onRemoved.removeListener(scheduleReload)
            chrome.bookmarks.onChildrenReordered.removeListener(scheduleReload)
            chrome.bookmarks.onImportBegan.removeListener(importBegan)
            chrome.bookmarks.onImportEnded.removeListener(importEnded)
        }
    }, [reload, scheduleReload])

    const folderTree = useMemo(() => roots.map(toFolderTreeNode), [roots])

    return {roots, folderTree, indexedRef, ready, reload}
}

export function isFolderNode(node: BookmarkManagerNode): boolean {
    return node.url === undefined
}

export function canModifyNode(node: BookmarkManagerNode | undefined): boolean {
    return node !== undefined && !node.permanent && !node.unmodifiable
}

export function folderPath(indexed: BookmarkManagerIndex, folderId: string | undefined): BookmarkManagerNode[] {
    const path: BookmarkManagerNode[] = []
    let current = folderId !== undefined ? indexed[folderId] : undefined
    while(current) {
        path.unshift(current)
        current = current.parentId !== undefined ? indexed[current.parentId] : undefined
    }
    return path
}

export function collectDescendantIds(node: BookmarkManagerNode): Set<string> {
    const ids = new Set<string>([node.id])
    for(const child of node.children) {
        for(const id of collectDescendantIds(child)) {
            ids.add(id)
        }
    }
    return ids
}

export function flattenNodes(nodes: BookmarkManagerNode[]): BookmarkManagerNode[] {
    const result: BookmarkManagerNode[] = []
    const walk = (list: BookmarkManagerNode[]) => {
        for(const node of list) {
            result.push(node)
            if(node.children.length > 0) {
                walk(node.children)
            }
        }
    }
    walk(nodes)
    return result
}

export function matchesSearch(node: BookmarkManagerNode, query: string): boolean {
    const text = query.trim().toLowerCase()
    if(!text) {
        return false
    }
    if(node.title.toLowerCase().includes(text)) {
        return true
    }
    return node.url !== undefined && node.url.toLowerCase().includes(text)
}

function convertNode(node: chrome.bookmarks.BookmarkTreeNode, indexed: BookmarkManagerIndex): BookmarkManagerNode {
    const converted: BookmarkManagerNode = {
        id: node.id,
        title: node.title,
        parentId: node.parentId,
        index: node.index,
        url: node.url,
        dateAdded: node.dateAdded !== undefined ? new Date(node.dateAdded) : undefined,
        dateLastUsed: node.dateLastUsed !== undefined ? new Date(node.dateLastUsed) : undefined,
        unmodifiable: node.unmodifiable === "managed",
        permanent: isPermanentFolder(node),
        children: (node.children ?? []).map(child => convertNode(child, indexed))
    }
    indexed[converted.id] = converted
    return converted
}

function isPermanentFolder(node: chrome.bookmarks.BookmarkTreeNode): boolean {
    if(node.url !== undefined) {
        return false
    }
    if(node.unmodifiable === "managed") {
        return true
    }
    if(node.folderType !== undefined) {
        return true
    }
    // 根节点下的系统目录在旧版Chrome中没有folderType，同样不能改名、移动或删除。
    return node.parentId === "0" || node.parentId === undefined
}

function toFolderTreeNode(node: BookmarkManagerNode): BookmarkTreeNode {
    return {
        id: node.id,
        title: node.title,
        parentId: node.parentId,
        children: node.children.filter(isFolderNode).map(toFolderTreeNode)
    }
}
