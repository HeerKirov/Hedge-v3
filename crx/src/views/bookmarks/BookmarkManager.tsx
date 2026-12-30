import { memo, RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react"
import styled, { css } from "styled-components"
import { Button, FormattedText, Icon, IconImg, Label, SecondaryText } from "@/components/universal"
import { DateInput, DynamicInputList, Input, KeywordList } from "@/components/form"
import { openBookmarkUrl } from "@/functions/bookmark-page"
import { DANBOORU_CONSTANTS, EHENTAI_CONSTANTS, FANBOX_CONSTANTS, FANTIA_CONSTANTS, GELBOORU_CONSTANTS, KEMONO_CONSTANTS, PIXIV_CONSTANTS, SANKAKUCOMPLEX_CONSTANTS } from "@/functions/sites"
import { AnalysedBookmark, analyseBookmarkTitle, BookmarkTreeNode, generateBookmarkTitle, useAnalyticalBookmark, useAutoUpdatePost, useRelatedBookmarks } from "@/hooks/bookmark"
import { BookmarkManagerNode, canModifyNode, collectDescendantIds, flattenNodes, folderPath, isFolderNode, matchesSearch, useBookmarkManagerTree } from "@/hooks/bookmark-manager"
import { useBookmarkPopupState } from "@/hooks/data"
import { TabState } from "@/hooks/tabs"
import { dates } from "@/utils/primitives"
import { useOutsideClick } from "@/utils/sensors"
import { DARK_MODE_COLORS, ELEMENT_HEIGHTS, FONT_SIZES, LIGHT_MODE_COLORS, RADIUS_SIZES, SPACINGS } from "@/styles"
import { PixivIcon, SankakuIcon, DanbooruIcon, EHentaiIcon, FanboxIcon, FantiaIcon, GelbooruIcon, KemonoIcon } from "@/styles/assets"

type Selection = {kind: "folder" | "bookmark", id: string}

type DialogState =
    | {type: "create-folder"}
    | {type: "create-bookmark"}
    | {type: "move", id: string}
    | null

export function BookmarkManager() {
    const { roots, folderTree, indexedRef, ready } = useBookmarkManagerTree()
    const [currentFolderId, setCurrentFolderId] = useState<string>()
    const [selection, setSelection] = useState<Selection | null>(null)
    const [searchText, setSearchText] = useState("")
    const [dialog, setDialog] = useState<DialogState>(null)

    const activeFolderId = currentFolderId ?? roots[0]?.id
    const currentFolder = activeFolderId !== undefined ? indexedRef.current[activeFolderId] : undefined
    const selectedNode = selection !== null ? indexedRef.current[selection.id] : undefined
    const searching = searchText.trim().length > 0

    useEffect(() => {
        if(!ready) {
            return
        }
        if(currentFolderId === undefined || indexedRef.current[currentFolderId] === undefined || !isFolderNode(indexedRef.current[currentFolderId]!)) {
            const fallback = roots[0]?.id
            setCurrentFolderId(fallback)
            setSelection(fallback !== undefined ? {kind: "folder", id: fallback} : null)
        }
    }, [ready, roots, currentFolderId, indexedRef])

    useEffect(() => {
        if(!ready || selection === null || currentFolderId === undefined) {
            return
        }
        // 只在书签树刷新后检查选中项是否还在，避免新建后、刷新前被误判为已删除。
        if(indexedRef.current[selection.id] === undefined) {
            setSelection({kind: "folder", id: currentFolderId})
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, roots])

    const listItems = useMemo(() => {
        if(!ready) {
            return []
        }
        if(searching) {
            return flattenNodes(roots).filter(node => !isFolderNode(node) && matchesSearch(node, searchText))
        }
        return currentFolder?.children ?? []
    }, [ready, searching, roots, searchText, currentFolder])

    const path = folderPath(indexedRef.current, activeFolderId)

    const selectFolder = useCallback((folderId: string) => {
        setCurrentFolderId(folderId)
        setSelection({kind: "folder", id: folderId})
        setSearchText("")
    }, [])

    const selectNode = useCallback((node: BookmarkManagerNode) => {
        setSelection({kind: isFolderNode(node) ? "folder" : "bookmark", id: node.id})
        if(searching && node.parentId !== undefined) {
            setCurrentFolderId(isFolderNode(node) ? node.id : node.parentId)
        }
    }, [searching])

    const openNode = useCallback(async (node: BookmarkManagerNode) => {
        if(isFolderNode(node)) {
            selectFolder(node.id)
        }else if(node.url) {
            await openBookmarkUrl(node.url)
        }
    }, [selectFolder])

    const createFolder = useCallback(async (title: string) => {
        if(activeFolderId === undefined) {
            return
        }
        const created = await chrome.bookmarks.create({parentId: activeFolderId, title})
        setDialog(null)
        setSearchText("")
        setSelection({kind: "folder", id: created.id})
    }, [activeFolderId])

    const createBookmark = useCallback(async (title: string, url: string) => {
        if(activeFolderId === undefined) {
            return
        }
        const analysed = analyseBookmarkTitle(title)
        const created = await chrome.bookmarks.create({
            parentId: activeFolderId,
            title: generateBookmarkTitle({...analysed, title: analysed.title || title || url}),
            url
        })
        setDialog(null)
        setSearchText("")
        setSelection({kind: "bookmark", id: created.id})
    }, [activeFolderId])

    const moveNode = useCallback(async (id: string, parentId: string) => {
        await chrome.bookmarks.move(id, {parentId})
        setDialog(null)
        const node = indexedRef.current[id]
        if(node && isFolderNode(node)) {
            setCurrentFolderId(id)
        }else if(node?.parentId !== undefined) {
            setCurrentFolderId(parentId)
        }
        setSelection(node ? {kind: isFolderNode(node) ? "folder" : "bookmark", id} : null)
    }, [indexedRef])

    const removeSelected = useCallback(async () => {
        if(!selectedNode || !canModifyNode(selectedNode)) {
            return
        }
        if(isFolderNode(selectedNode)) {
            const ok = window.confirm(selectedNode.children.length > 0 ? `确定删除目录“${selectedNode.title}”及其全部内容吗？` : `确定删除目录“${selectedNode.title}”吗？`)
            if(!ok) {
                return
            }
            await chrome.bookmarks.removeTree(selectedNode.id)
            const parentId = selectedNode.parentId
            if(parentId !== undefined && parentId !== "0") {
                setCurrentFolderId(parentId)
                setSelection({kind: "folder", id: parentId})
            }
        }else{
            const ok = window.confirm(`确定删除书签“${analyseBookmarkTitle(selectedNode.title).title || selectedNode.title}”吗？`)
            if(!ok) {
                return
            }
            await chrome.bookmarks.remove(selectedNode.id)
            setSelection(activeFolderId !== undefined ? {kind: "folder", id: activeFolderId} : null)
        }
    }, [selectedNode, activeFolderId])

    const renameFolder = useCallback(async (id: string, title: string) => {
        const node = indexedRef.current[id]
        if(!canModifyNode(node) || title.trim() === "" || title === node?.title) {
            return
        }
        await chrome.bookmarks.update(id, {title: title.trim()})
    }, [indexedRef])

    const updateBookmarkTitle = useCallback(async (id: string, title: string) => {
        await chrome.bookmarks.update(id, {title})
    }, [])

    const updateBookmarkUrl = useCallback(async (id: string, url: string) => {
        if(url.trim() === "") {
            return
        }
        await chrome.bookmarks.update(id, {url: url.trim()})
    }, [])

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if(dialog !== null) {
                return
            }
            const target = e.target as HTMLElement | null
            if(target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
                return
            }
            if(e.key === "Delete") {
                e.preventDefault()
                void removeSelected()
            }else if(e.key === "Enter" && selectedNode) {
                e.preventDefault()
                void openNode(selectedNode)
            }
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [dialog, removeSelected, openNode, selectedNode])

    if(!ready) {
        return <RootDiv><EmptyHint>正在加载书签...</EmptyHint></RootDiv>
    }

    return <RootDiv>
        <ToolbarDiv>
            <SearchBoxDiv>
                <Icon icon="search"/>
                <Input width="100%" placeholder="搜索全部书签" value={searchText} updateOnInput onUpdateValue={setSearchText}/>
            </SearchBoxDiv>
            <Button size="small" mode="border" onClick={() => setDialog({type: "create-folder"})} disabled={activeFolderId === undefined}><Icon icon="folder" mr={1}/>新建目录</Button>
            <Button size="small" mode="border" onClick={() => setDialog({type: "create-bookmark"})} disabled={activeFolderId === undefined}><Icon icon="plus" mr={1}/>新建书签</Button>
            <Button size="small" mode="border" type="danger" onClick={() => { void removeSelected() }} disabled={!canModifyNode(selectedNode)}><Icon icon="trash" mr={1}/>删除</Button>
        </ToolbarDiv>
        <BodyDiv>
            <LeftDiv>
                <FolderTree nodes={folderTree} selectedId={activeFolderId} onSelect={selectFolder}/>
            </LeftDiv>
            <MiddleDiv>
                <MiddleHeaderDiv>
                    {searching
                        ? <FormattedText bold>搜索结果 · {listItems.length}</FormattedText>
                        : <BreadcrumbDiv>
                            {path.map((folder, index) => <BreadcrumbItem key={folder.id} $current={index === path.length - 1} onClick={() => selectFolder(folder.id)}>{folder.title}</BreadcrumbItem>)}
                        </BreadcrumbDiv>}
                </MiddleHeaderDiv>
                <ItemList
                    items={listItems}
                    selectedId={selection?.id}
                    searching={searching}
                    indexedRef={indexedRef}
                    onSelect={selectNode}
                    onOpen={openNode}
                />
            </MiddleDiv>
            <RightDiv>
                <DetailPanel
                    node={selectedNode}
                    folderTree={folderTree}
                    indexedRef={indexedRef}
                    onRenameFolder={renameFolder}
                    onUpdateBookmarkTitle={updateBookmarkTitle}
                    onUpdateBookmarkUrl={updateBookmarkUrl}
                    onMove={id => setDialog({type: "move", id})}
                    onOpen={openNode}
                    onDelete={() => { void removeSelected() }}
                    onSelectRelated={id => {
                        const node = indexedRef.current[id]
                        if(node) {
                            if(node.parentId !== undefined) {
                                setCurrentFolderId(node.parentId)
                            }
                            setSearchText("")
                            setSelection({kind: "bookmark", id})
                        }
                    }}
                />
            </RightDiv>
        </BodyDiv>
        {dialog?.type === "create-folder" && <TextDialog title="新建目录" label="目录名称" confirmText="创建" onCancel={() => setDialog(null)} onConfirm={title => { void createFolder(title) }}/>}
        {dialog?.type === "create-bookmark" && <BookmarkCreateDialog onCancel={() => setDialog(null)} onConfirm={(title, url) => { void createBookmark(title, url) }}/>}
        {dialog?.type === "move" && <MoveDialog
            node={indexedRef.current[dialog.id]}
            folderTree={folderTree}
            indexedRef={indexedRef}
            onCancel={() => setDialog(null)}
            onConfirm={parentId => { void moveNode(dialog.id, parentId) }}
        />}
    </RootDiv>
}

const FolderTree = memo(function FolderTree(props: {nodes: BookmarkTreeNode[], selectedId: string | undefined, onSelect: (id: string) => void}) {
    const indexedRef = useMemo(() => {
        const indexed: Record<string, BookmarkTreeNode | undefined> = {}
        const walk = (nodes: BookmarkTreeNode[]) => {
            for(const node of nodes) {
                indexed[node.id] = node
                walk(node.children)
            }
        }
        walk(props.nodes)
        return {current: indexed}
    }, [props.nodes])

    const { collapseState, setCollapseState } = useBookmarkPopupState(props.selectedId, indexedRef)

    useEffect(() => {
        let node = props.selectedId !== undefined ? indexedRef.current[props.selectedId] : undefined
        while(node?.parentId !== undefined) {
            setCollapseState(node.parentId, true)
            node = indexedRef.current[node.parentId]
        }
    }, [props.selectedId, indexedRef, setCollapseState])

    return <FolderTreeDiv>
        {props.nodes.map(node => <FolderTreeNode
            key={node.id}
            node={node}
            layer={0}
            selectedId={props.selectedId}
            collapseState={collapseState}
            onToggle={setCollapseState}
            onSelect={props.onSelect}
        />)}
    </FolderTreeDiv>
})

const FolderTreeNode = memo(function FolderTreeNode(props: {
    node: BookmarkTreeNode
    layer: number
    selectedId: string | undefined
    collapseState: Record<string, "OPEN" | "CLOSED" | "TEMP_OPEN">
    onToggle: (id: string, open: boolean) => void
    onSelect: (id: string) => void
}) {
    const { node, layer, selectedId, collapseState, onToggle, onSelect } = props
    const isOpen = collapseState[node.id] === "OPEN" || collapseState[node.id] === "TEMP_OPEN"
    const hasChildren = node.children.length > 0

    return <>
        <FolderTreeNodeDiv $layer={layer} $selected={selectedId === node.id} onClick={() => onSelect(node.id)}>
            <CaretDiv onClick={e => {
                e.stopPropagation()
                if(hasChildren) {
                    onToggle(node.id, !isOpen)
                }
            }}>
                {hasChildren ? <Icon icon={isOpen ? "caret-down" : "caret-right"}/> : <span/>}
            </CaretDiv>
            <Icon icon={isOpen && hasChildren ? "folder-open" : "folder"} mr={1}/>
            <span className="title">{node.title}</span>
        </FolderTreeNodeDiv>
        {isOpen && node.children.map(child => <FolderTreeNode
            key={child.id}
            node={child}
            layer={layer + 1}
            selectedId={selectedId}
            collapseState={collapseState}
            onToggle={onToggle}
            onSelect={onSelect}
        />)}
    </>
})

const ItemList = memo(function ItemList(props: {
    items: BookmarkManagerNode[]
    selectedId: string | undefined
    searching: boolean
    indexedRef: RefObject<Record<string, BookmarkManagerNode | undefined>>
    onSelect: (node: BookmarkManagerNode) => void
    onOpen: (node: BookmarkManagerNode) => void
}) {
    if(props.items.length === 0) {
        return <EmptyHint>{props.searching ? "没有匹配的书签。" : "这个目录是空的。"}</EmptyHint>
    }

    return <ItemListDiv>
        {props.items.map(item => <ItemRow
            key={item.id}
            node={item}
            selected={props.selectedId === item.id}
            searching={props.searching}
            parentTitle={item.parentId !== undefined ? props.indexedRef.current[item.parentId]?.title : undefined}
            onSelect={props.onSelect}
            onOpen={props.onOpen}
        />)}
    </ItemListDiv>
})

const ItemRow = memo(function ItemRow(props: {
    node: BookmarkManagerNode
    selected: boolean
    searching: boolean
    parentTitle: string | undefined
    onSelect: (node: BookmarkManagerNode) => void
    onOpen: (node: BookmarkManagerNode) => void
}) {
    const { node, selected, searching, parentTitle, onSelect, onOpen } = props
    const analysed = !isFolderNode(node) ? analyseBookmarkTitle(node.title) : null

    return <ItemRowDiv $selected={selected} onClick={() => onSelect(node)} onDoubleClick={() => onOpen(node)}>
        {isFolderNode(node) ? <Icon icon="folder"/> : <BookmarkFavicon url={node.url ?? ""}/>}
        <div className="content">
            <div className="title">
                {analysed ? analysed.title || node.title : node.title}
                {analysed && analysed.otherTitles.length > 0 && <FormattedText color="secondary" size="small" ml={1}>({analysed.otherTitles.join("/")})</FormattedText>}
            </div>
            <div className="meta">
                {analysed && analysed.labels.length > 0 && <span>{analysed.labels.map(label => `[${label}]`).join("")}</span>}
                {analysed && analysed.comments.length > 0 && <span>{analysed.comments.join(" / ")}</span>}
                {analysed?.lastUpdated?.date && <span>{dates.toFormatDate(analysed.lastUpdated.date)}</span>}
                {searching && parentTitle && <span>{parentTitle}</span>}
                {!isFolderNode(node) && node.url && <span className="url">{node.url}</span>}
            </div>
        </div>
    </ItemRowDiv>
})

const DetailPanel = memo(function DetailPanel(props: {
    node: BookmarkManagerNode | undefined
    folderTree: BookmarkTreeNode[]
    indexedRef: RefObject<Record<string, BookmarkManagerNode | undefined>>
    onRenameFolder: (id: string, title: string) => Promise<void>
    onUpdateBookmarkTitle: (id: string, title: string) => Promise<void>
    onUpdateBookmarkUrl: (id: string, url: string) => Promise<void>
    onMove: (id: string) => void
    onOpen: (node: BookmarkManagerNode) => void
    onDelete: () => void
    onSelectRelated: (id: string) => void
}) {
    const { node } = props
    if(node === undefined) {
        return <EmptyHint>选择一个目录或书签以查看详情。</EmptyHint>
    }
    if(isFolderNode(node)) {
        return <FolderDetail node={node} onRenameFolder={props.onRenameFolder} onMove={props.onMove} onOpen={props.onOpen} onDelete={props.onDelete}/>
    }
    return <BookmarkDetail
        node={node}
        folderTree={props.folderTree}
        indexedRef={props.indexedRef}
        onUpdateBookmarkTitle={props.onUpdateBookmarkTitle}
        onUpdateBookmarkUrl={props.onUpdateBookmarkUrl}
        onMove={props.onMove}
        onOpen={props.onOpen}
        onDelete={props.onDelete}
        onSelectRelated={props.onSelectRelated}
    />
})

const FolderDetail = memo(function FolderDetail(props: {
    node: BookmarkManagerNode
    onRenameFolder: (id: string, title: string) => Promise<void>
    onMove: (id: string) => void
    onOpen: (node: BookmarkManagerNode) => void
    onDelete: () => void
}) {
    const { node } = props
    const editable = canModifyNode(node)

    return <DetailDiv>
        <Label>目录</Label>
        {editable
            ? <Input width="100%" value={node.title} onUpdateValue={title => { void props.onRenameFolder(node.id, title) }}/>
            : <FormattedText bold>{node.title}</FormattedText>}
        <SecondaryText>{node.permanent ? "系统目录不能改名、移动或删除。" : node.unmodifiable ? "此目录由策略管理，不能修改。" : `包含 ${node.children.length} 项`}</SecondaryText>
        <ActionRowDiv>
            <Button size="small" mode="border" onClick={() => props.onOpen(node)}><Icon icon="folder-open" mr={1}/>打开</Button>
            <Button size="small" mode="border" disabled={!editable} onClick={() => props.onMove(node.id)}><Icon icon="arrow-right" mr={1}/>移动</Button>
            <Button size="small" mode="border" type="danger" disabled={!editable} onClick={props.onDelete}><Icon icon="trash" mr={1}/>删除</Button>
        </ActionRowDiv>
    </DetailDiv>
})

const BookmarkDetail = memo(function BookmarkDetail(props: {
    node: BookmarkManagerNode
    folderTree: BookmarkTreeNode[]
    indexedRef: RefObject<Record<string, BookmarkManagerNode | undefined>>
    onUpdateBookmarkTitle: (id: string, title: string) => Promise<void>
    onUpdateBookmarkUrl: (id: string, url: string) => Promise<void>
    onMove: (id: string) => void
    onOpen: (node: BookmarkManagerNode) => void
    onDelete: () => void
    onSelectRelated: (id: string) => void
}) {
    const { node } = props
    const editable = canModifyNode(node)
    const bookmarkState = useMemo(() => ({
        id: node.id,
        title: node.title,
        url: node.url ?? "",
        parent: node.parentId !== undefined ? {id: node.parentId, title: props.indexedRef.current[node.parentId]?.title ?? ""} : undefined,
        dateAdded: node.dateAdded,
        dateLastUsed: node.dateLastUsed
    }), [node, props.indexedRef])

    const updateBookmarkState = useCallback(async (info: {title?: string}) => {
        if(info.title !== undefined) {
            await props.onUpdateBookmarkTitle(node.id, info.title)
        }
    }, [node.id, props.onUpdateBookmarkTitle])

    const { bookmarkInfo, updateBookmarkInfo } = useAnalyticalBookmark(bookmarkState, updateBookmarkState)
    const tabState = useTabStateOfUrl(node.url)
    const parentTitle = node.parentId !== undefined ? props.indexedRef.current[node.parentId]?.title : undefined

    if(bookmarkInfo === null) {
        return <EmptyHint>正在解析书签...</EmptyHint>
    }

    return <DetailDiv>
        <Label>书签</Label>
        <Input width="100%" placeholder="名称" value={bookmarkInfo.title} disabled={!editable} onUpdateValue={title => { void updateBookmarkInfo({title}) }}/>
        <Input width="100%" placeholder="URL" value={node.url ?? ""} disabled={!editable} onUpdateValue={url => { void props.onUpdateBookmarkUrl(node.id, url) }}/>
        <SecondaryText>所在目录：{parentTitle ?? "(无目录)"}</SecondaryText>
        <DynamicInputList mode="stretch" size="small" theme="underline" placeholder="新增别名" disabled={!editable} values={bookmarkInfo.otherTitles} onUpdateValues={editable ? values => { void updateBookmarkInfo({otherTitles: values}) } : undefined}/>
        <KeywordList editable={editable} placeholder="新增关键词" inputTheme="underline" keywords={bookmarkInfo.labels} onUpdateKeywords={editable ? labels => { void updateBookmarkInfo({labels}) } : undefined}/>
        <Input type="textarea" width="100%" minHeight="4em" placeholder="备注" disabled={!editable} value={bookmarkInfo.comments.join("\n")} onUpdateValue={comments => { void updateBookmarkInfo({comments: comments.split("\n").filter(comment => comment.trim().length > 0)}) }}/>
        <LastUpdatedEditor date={bookmarkInfo.lastUpdated?.date ?? null} post={bookmarkInfo.lastUpdated?.post ?? null} tabState={tabState} disabled={!editable} updateBookmarkInfo={updateBookmarkInfo}/>
        <RelatedBookmarks selfId={node.id} title={bookmarkInfo.title} onSelect={props.onSelectRelated}/>
        <ActionRowDiv>
            <Button size="small" mode="border" onClick={() => props.onOpen(node)}><Icon icon="up-right-from-square" mr={1}/>打开</Button>
            <Button size="small" mode="border" disabled={!editable} onClick={() => props.onMove(node.id)}><Icon icon="arrow-right" mr={1}/>移动</Button>
            <Button size="small" mode="border" type="danger" disabled={!editable} onClick={props.onDelete}><Icon icon="trash" mr={1}/>删除</Button>
        </ActionRowDiv>
    </DetailDiv>
})

const LastUpdatedEditor = memo(function LastUpdatedEditor(props: {
    date: Date | null
    post: string | null
    tabState: TabState
    disabled: boolean
    updateBookmarkInfo: (info: Partial<AnalysedBookmark>) => Promise<void>
}) {
    const { date, post, tabState, disabled, updateBookmarkInfo } = props
    const [autoUpdateForm, setAutoUpdateForm] = useState<{post: string, date: Date, notFirstPage: boolean} | null>(null)
    const { isArtworksPage, getAutoUpdateValue } = useAutoUpdatePost(tabState)

    const updateLastUpdatedDate = useCallback((next: Date | undefined) => { void updateBookmarkInfo({lastUpdated: {date: next ?? null, post: post ?? null}}) }, [post, updateBookmarkInfo])
    const updateLastUpdatedPost = useCallback((next: string | null) => { void updateBookmarkInfo({lastUpdated: {date: date ?? null, post: next}}) }, [date, updateBookmarkInfo])

    const clickUpdate = useCallback(async () => {
        const autoUpdateValue = await getAutoUpdateValue()
        if(autoUpdateValue) {
            setAutoUpdateForm(autoUpdateValue)
        }
    }, [getAutoUpdateValue])

    const clickConfirm = useCallback(() => {
        if(autoUpdateForm) {
            void updateBookmarkInfo({lastUpdated: {date: autoUpdateForm.date, post: autoUpdateForm.post}})
            setAutoUpdateForm(null)
        }
    }, [autoUpdateForm, updateBookmarkInfo])

    const autoUpdateFormDivRef = useRef<HTMLDivElement>(null)
    useOutsideClick(autoUpdateFormDivRef, useCallback(() => setAutoUpdateForm(null), []), isArtworksPage && !!autoUpdateForm)

    return (isArtworksPage && autoUpdateForm) ? <AutoUpdateFormDiv ref={autoUpdateFormDivRef} $notFirstPage={autoUpdateForm.notFirstPage}>
        <div className="info">更新为: <span>{autoUpdateForm.post}</span> / <span>{dates.toFormatDate(autoUpdateForm.date)}</span></div>
        <Button square size="small" mode="filled" type={autoUpdateForm.notFirstPage ? "warning" : "primary"} onClick={clickConfirm}><Icon icon="check"/></Button>
        {autoUpdateForm.notFirstPage && <div className="warning"><Icon icon="warning"/>当前页面并非列表的第一页，因此请注意信息的有效性。</div>}
    </AutoUpdateFormDiv> : <LastUpdatedDiv>
        <Input theme="underline" size="small" width="50%" placeholder="最后收集的post" textAlign="right" disabled={disabled} value={post} onUpdateValue={updateLastUpdatedPost}/>
        <span>/</span>
        <DateInput mode="date" theme="underline" size="small" width="50%" placeholder="最后收集的日期" disabled={disabled} value={date ?? undefined} onUpdateValue={updateLastUpdatedDate}/>
        {isArtworksPage && !disabled && <Button square size="small" mode="filled" type="success" onClick={clickUpdate}><Icon icon="sync"/></Button>}
    </LastUpdatedDiv>
})

const RelatedBookmarks = memo(function RelatedBookmarks(props: {selfId: string, title: string, onSelect: (id: string) => void}) {
    const relatedBookmarks = useRelatedBookmarks(props.selfId, props.title)
    const [expanded, setExpanded] = useState(false)
    const list = relatedBookmarks.length < 5 || expanded ? relatedBookmarks : relatedBookmarks.slice(0, 5)

    if(relatedBookmarks.length === 0) {
        return null
    }

    return <RelatedDiv>
        <Label>相关书签</Label>
        {list.map(bookmark => <RelatedItemDiv key={bookmark.id} onClick={() => props.onSelect(bookmark.id)}>
            <BookmarkFavicon url={bookmark.url}/>
            <span className="title">{bookmark.analytical.title}</span>
            {bookmark.analytical.lastUpdated?.date && <SecondaryText>{dates.toFormatDate(bookmark.analytical.lastUpdated.date)}</SecondaryText>}
        </RelatedItemDiv>)}
        {relatedBookmarks.length > 5 && <Button size="tiny" width="100%" onClick={() => setExpanded(v => !v)}><Icon icon={expanded ? "caret-up" : "caret-down"} mr={1}/>{expanded ? "收起" : "展开"}</Button>}
    </RelatedDiv>
})

const BookmarkFavicon = memo(function BookmarkFavicon(props: {url: string}) {
    const favIcon = useMemo(() => {
        try {
            const u = new URL(props.url)
            if(PIXIV_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={PixivIcon}/>
            }else if(SANKAKUCOMPLEX_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={SankakuIcon}/>
            }else if(DANBOORU_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={DanbooruIcon}/>
            }else if(EHENTAI_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={EHentaiIcon}/>
            }else if(FANBOX_CONSTANTS.REGEXES.HOST.test(u.hostname)) {
                return <IconImg src={FanboxIcon}/>
            }else if(FANTIA_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={FantiaIcon}/>
            }else if(GELBOORU_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={GelbooruIcon}/>
            }else if(KEMONO_CONSTANTS.HOSTS.includes(u.hostname)) {
                return <IconImg src={KemonoIcon}/>
            }
            return <IconImg src={`${u.origin}/favicon.ico`}/>
        }catch{
            return <Icon icon="bookmark"/>
        }
    }, [props.url])

    return favIcon
})

const TextDialog = memo(function TextDialog(props: {title: string, label: string, confirmText: string, onCancel: () => void, onConfirm: (value: string) => void}) {
    const [value, setValue] = useState("")
    return <DialogMask onClick={props.onCancel}>
        <DialogDiv onClick={e => e.stopPropagation()}>
            <Label>{props.title}</Label>
            <Input width="100%" autoFocus placeholder={props.label} value={value} updateOnInput onUpdateValue={setValue} onEnter={() => value.trim() && props.onConfirm(value.trim())}/>
            <ActionRowDiv>
                <Button size="small" onClick={props.onCancel}>取消</Button>
                <Button size="small" mode="filled" type="primary" disabled={value.trim() === ""} onClick={() => props.onConfirm(value.trim())}>{props.confirmText}</Button>
            </ActionRowDiv>
        </DialogDiv>
    </DialogMask>
})

const BookmarkCreateDialog = memo(function BookmarkCreateDialog(props: {onCancel: () => void, onConfirm: (title: string, url: string) => void}) {
    const [title, setTitle] = useState("")
    const [url, setUrl] = useState("")
    const canConfirm = url.trim() !== ""

    return <DialogMask onClick={props.onCancel}>
        <DialogDiv onClick={e => e.stopPropagation()}>
            <Label>新建书签</Label>
            <Input width="100%" autoFocus placeholder="名称" value={title} updateOnInput onUpdateValue={setTitle}/>
            <Input width="100%" placeholder="URL" value={url} updateOnInput onUpdateValue={setUrl} onEnter={() => canConfirm && props.onConfirm(title.trim(), url.trim())}/>
            <ActionRowDiv>
                <Button size="small" onClick={props.onCancel}>取消</Button>
                <Button size="small" mode="filled" type="primary" disabled={!canConfirm} onClick={() => props.onConfirm(title.trim(), url.trim())}>创建</Button>
            </ActionRowDiv>
        </DialogDiv>
    </DialogMask>
})

const MoveDialog = memo(function MoveDialog(props: {
    node: BookmarkManagerNode | undefined
    folderTree: BookmarkTreeNode[]
    indexedRef: RefObject<Record<string, BookmarkManagerNode | undefined>>
    onCancel: () => void
    onConfirm: (parentId: string) => void
}) {
    const [parentId, setParentId] = useState(props.node?.parentId)
    const blockedIds = useMemo(() => {
        if(props.node === undefined || !isFolderNode(props.node)) {
            return new Set<string>()
        }
        return collectDescendantIds(props.node)
    }, [props.node])

    if(props.node === undefined) {
        return null
    }

    return <DialogMask onClick={props.onCancel}>
        <DialogDiv onClick={e => e.stopPropagation()}>
            <Label>移动到目录</Label>
            <MoveTreeDiv>
                {props.folderTree.map(node => <MoveTreeNode key={node.id} node={node} layer={0} selectedId={parentId} blockedIds={blockedIds} onSelect={setParentId}/>)}
            </MoveTreeDiv>
            <ActionRowDiv>
                <Button size="small" onClick={props.onCancel}>取消</Button>
                <Button size="small" mode="filled" type="primary" disabled={parentId === undefined || parentId === props.node.parentId || blockedIds.has(parentId)} onClick={() => parentId && props.onConfirm(parentId)}>移动</Button>
            </ActionRowDiv>
        </DialogDiv>
    </DialogMask>
})

const MoveTreeNode = memo(function MoveTreeNode(props: {node: BookmarkTreeNode, layer: number, selectedId: string | undefined, blockedIds: Set<string>, onSelect: (id: string) => void}) {
    const disabled = props.blockedIds.has(props.node.id)
    return <>
        <MoveTreeNodeDiv $layer={props.layer} $selected={props.selectedId === props.node.id} $disabled={disabled} onClick={() => !disabled && props.onSelect(props.node.id)}>
            <Icon icon="folder" mr={1}/>{props.node.title}
        </MoveTreeNodeDiv>
        {props.node.children.map(child => <MoveTreeNode key={child.id} node={child} layer={props.layer + 1} selectedId={props.selectedId} blockedIds={props.blockedIds} onSelect={props.onSelect}/>)}
    </>
})

function useTabStateOfUrl(url: string | undefined): TabState {
    const [tabState, setTabState] = useState<TabState>({status: "unloaded", tabId: undefined, url, urlWithoutHash: url, windowId: undefined})

    useEffect(() => {
        let cancelled = false
        const refresh = async () => {
            if(!url) {
                setTabState({status: "unloaded", tabId: undefined, url, urlWithoutHash: url, windowId: undefined})
                return
            }
            const tabs = await chrome.tabs.query({})
            const tab = tabs.find(item => item.url === url)
            if(!cancelled) {
                setTabState({
                    status: tab?.status ?? "complete",
                    tabId: tab?.id,
                    url,
                    urlWithoutHash: url.split("#")[0],
                    windowId: tab?.windowId
                })
            }
        }
        void refresh()
        const listener = () => { void refresh() }
        chrome.tabs.onUpdated.addListener(listener)
        chrome.tabs.onRemoved.addListener(listener)
        return () => {
            cancelled = true
            chrome.tabs.onUpdated.removeListener(listener)
            chrome.tabs.onRemoved.removeListener(listener)
        }
    }, [url])

    return tabState
}

const RootDiv = styled.div`
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    background-color: ${LIGHT_MODE_COLORS["background"]};
    color: ${LIGHT_MODE_COLORS["text"]};
    @media (prefers-color-scheme: dark) {
        background-color: ${DARK_MODE_COLORS["background"]};
        color: ${DARK_MODE_COLORS["text"]};
    }
`

const ToolbarDiv = styled.div`
    display: flex;
    align-items: center;
    gap: ${SPACINGS[2]};
    padding: ${SPACINGS[2]} ${SPACINGS[3]};
    border-bottom: solid 1px ${LIGHT_MODE_COLORS["border"]};
    background-color: ${LIGHT_MODE_COLORS["block"]};
    @media (prefers-color-scheme: dark) {
        border-bottom-color: ${DARK_MODE_COLORS["border"]};
        background-color: ${DARK_MODE_COLORS["block"]};
    }
`

const SearchBoxDiv = styled.div`
    display: flex;
    align-items: center;
    gap: ${SPACINGS[2]};
    flex: 1;
    min-width: 0;
    padding: 0 ${SPACINGS[2]};
    border: solid 1px ${LIGHT_MODE_COLORS["border"]};
    border-radius: ${RADIUS_SIZES["std"]};
    background-color: ${LIGHT_MODE_COLORS["background"]};
    @media (prefers-color-scheme: dark) {
        border-color: ${DARK_MODE_COLORS["border"]};
        background-color: ${DARK_MODE_COLORS["background"]};
    }
    input {
        border: none;
        background: transparent;
        box-shadow: none;
    }
`

const BodyDiv = styled.div`
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr) 340px;
`

const PaneCSS = css`
    min-width: 0;
    min-height: 0;
    overflow: auto;
    background-color: ${LIGHT_MODE_COLORS["block"]};
    @media (prefers-color-scheme: dark) {
        background-color: ${DARK_MODE_COLORS["block"]};
    }
`

const LeftDiv = styled.div`
    ${PaneCSS};
    border-right: solid 1px ${LIGHT_MODE_COLORS["border"]};
    @media (prefers-color-scheme: dark) {
        border-right-color: ${DARK_MODE_COLORS["border"]};
    }
`

const MiddleDiv = styled.div`
    ${PaneCSS};
    display: flex;
    flex-direction: column;
    background-color: ${LIGHT_MODE_COLORS["background"]};
    @media (prefers-color-scheme: dark) {
        background-color: ${DARK_MODE_COLORS["background"]};
    }
`

const RightDiv = styled.div`
    ${PaneCSS};
    border-left: solid 1px ${LIGHT_MODE_COLORS["border"]};
    @media (prefers-color-scheme: dark) {
        border-left-color: ${DARK_MODE_COLORS["border"]};
    }
`

const FolderTreeDiv = styled.div`
    padding: ${SPACINGS[2]} 0;
`

const FolderTreeNodeDiv = styled.div<{ $layer: number, $selected: boolean }>`
    display: flex;
    align-items: center;
    gap: ${SPACINGS[1]};
    padding: ${SPACINGS[1]} ${SPACINGS[2]} ${SPACINGS[1]} ${p => `calc(${SPACINGS[2]} + ${p.$layer * 0.9}rem)`};
    cursor: pointer;
    ${p => p.$selected && css`
        background-color: ${LIGHT_MODE_COLORS["primary"]};
        color: ${LIGHT_MODE_COLORS["text-inverted"]};
        @media (prefers-color-scheme: dark) {
            background-color: ${DARK_MODE_COLORS["primary"]};
            color: ${DARK_MODE_COLORS["text-inverted"]};
        }
    `}
    .title {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
`

const CaretDiv = styled.div`
    width: 1em;
    flex: 0 0 auto;
    text-align: center;
`

const MiddleHeaderDiv = styled.div`
    padding: ${SPACINGS[2]} ${SPACINGS[3]};
    border-bottom: solid 1px ${LIGHT_MODE_COLORS["border"]};
    background-color: ${LIGHT_MODE_COLORS["block"]};
    @media (prefers-color-scheme: dark) {
        border-bottom-color: ${DARK_MODE_COLORS["border"]};
        background-color: ${DARK_MODE_COLORS["block"]};
    }
`

const BreadcrumbDiv = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: ${SPACINGS[1]};
    align-items: center;
`

const BreadcrumbItem = styled.button<{ $current: boolean }>`
    background: none;
    color: ${p => p.$current ? LIGHT_MODE_COLORS["text"] : LIGHT_MODE_COLORS["primary"]};
    cursor: ${p => p.$current ? "default" : "pointer"};
    font-weight: ${p => p.$current ? 700 : 400};
    @media (prefers-color-scheme: dark) {
        color: ${p => p.$current ? DARK_MODE_COLORS["text"] : DARK_MODE_COLORS["primary"]};
    }
    &:not(:last-child)::after {
        content: "/";
        margin-left: ${SPACINGS[1]};
        color: ${LIGHT_MODE_COLORS["secondary-text"]};
    }
`

const ItemListDiv = styled.div`
    flex: 1;
    overflow: auto;
`

const ItemRowDiv = styled.div<{ $selected: boolean }>`
    display: flex;
    align-items: flex-start;
    gap: ${SPACINGS[2]};
    padding: ${SPACINGS[2]} ${SPACINGS[3]};
    cursor: pointer;
    border-bottom: solid 1px ${LIGHT_MODE_COLORS["border"]};
    @media (prefers-color-scheme: dark) {
        border-bottom-color: ${DARK_MODE_COLORS["border"]};
    }
    ${p => p.$selected && css`
        background-color: ${LIGHT_MODE_COLORS["primary"]};
        color: ${LIGHT_MODE_COLORS["text-inverted"]};
        @media (prefers-color-scheme: dark) {
            background-color: ${DARK_MODE_COLORS["primary"]};
            color: ${DARK_MODE_COLORS["text-inverted"]};
        }
    `}
    .content {
        min-width: 0;
        flex: 1;
    }
    .title {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .meta {
        display: flex;
        flex-wrap: wrap;
        gap: ${SPACINGS[2]};
        margin-top: ${SPACINGS[1]};
        font-size: ${FONT_SIZES["small"]};
        color: ${p => p.$selected ? LIGHT_MODE_COLORS["text-inverted"] : LIGHT_MODE_COLORS["secondary-text"]};
        @media (prefers-color-scheme: dark) {
            color: ${p => p.$selected ? DARK_MODE_COLORS["text-inverted"] : DARK_MODE_COLORS["secondary-text"]};
        }
    }
    .url {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 100%;
    }
`

const DetailDiv = styled.div`
    display: flex;
    flex-direction: column;
    gap: ${SPACINGS[2]};
    padding: ${SPACINGS[3]};
`

const ActionRowDiv = styled.div`
    display: flex;
    gap: ${SPACINGS[2]};
    justify-content: flex-end;
    flex-wrap: wrap;
`

const LastUpdatedDiv = styled.div`
    display: flex;
    justify-content: space-between;
    align-items: center;
    input {
        font-family: monospace;
    }
    > button {
        margin-left: ${SPACINGS[1]};
    }
`

const AutoUpdateFormDiv = styled.div<{ $notFirstPage: boolean }>`
    display: flex;
    flex-wrap: wrap;
    gap: ${SPACINGS[1]};
    > .info {
        box-sizing: border-box;
        width: calc(100% - ${ELEMENT_HEIGHTS["small"]} - ${SPACINGS[1]});
        padding: ${SPACINGS[1]} ${SPACINGS[2]};
        border-radius: ${RADIUS_SIZES["std"]};
        background-color: ${p => p.$notFirstPage ? LIGHT_MODE_COLORS["warning"] : LIGHT_MODE_COLORS["primary"]};
        color: ${LIGHT_MODE_COLORS["text-inverted"]};
        > span {
            font-family: monospace;
        }
    }
    > .warning {
        width: 100%;
        font-size: ${FONT_SIZES["small"]};
    }
`

const RelatedDiv = styled.div`
    padding: ${SPACINGS[2]};
    border-radius: ${RADIUS_SIZES["std"]};
    background-color: ${LIGHT_MODE_COLORS["tertiary"]};
    @media (prefers-color-scheme: dark) {
        background-color: ${DARK_MODE_COLORS["tertiary"]};
    }
`

const RelatedItemDiv = styled.div`
    display: flex;
    align-items: center;
    gap: ${SPACINGS[1]};
    padding: ${SPACINGS[1]} 0;
    cursor: pointer;
    .title {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
`

const EmptyHint = styled.div`
    padding: ${SPACINGS[6]};
    text-align: center;
    color: ${LIGHT_MODE_COLORS["secondary-text"]};
    @media (prefers-color-scheme: dark) {
        color: ${DARK_MODE_COLORS["secondary-text"]};
    }
`

const DialogMask = styled.div`
    position: fixed;
    inset: 0;
    background-color: rgba(0, 0, 0, 0.35);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 20;
`

const DialogDiv = styled.div`
    width: min(420px, calc(100vw - 2rem));
    display: flex;
    flex-direction: column;
    gap: ${SPACINGS[2]};
    padding: ${SPACINGS[4]};
    border-radius: ${RADIUS_SIZES["large"]};
    background-color: ${LIGHT_MODE_COLORS["block"]};
    @media (prefers-color-scheme: dark) {
        background-color: ${DARK_MODE_COLORS["block"]};
    }
`

const MoveTreeDiv = styled.div`
    max-height: 320px;
    overflow: auto;
    border: solid 1px ${LIGHT_MODE_COLORS["border"]};
    border-radius: ${RADIUS_SIZES["std"]};
    @media (prefers-color-scheme: dark) {
        border-color: ${DARK_MODE_COLORS["border"]};
    }
`

const MoveTreeNodeDiv = styled.div<{ $layer: number, $selected: boolean, $disabled: boolean }>`
    padding: ${SPACINGS[1]} ${SPACINGS[2]} ${SPACINGS[1]} ${p => `calc(${SPACINGS[2]} + ${p.$layer * 0.9}rem)`};
    cursor: ${p => p.$disabled ? "not-allowed" : "pointer"};
    opacity: ${p => p.$disabled ? 0.45 : 1};
    ${p => p.$selected && css`
        background-color: ${LIGHT_MODE_COLORS["primary"]};
        color: ${LIGHT_MODE_COLORS["text-inverted"]};
        @media (prefers-color-scheme: dark) {
            background-color: ${DARK_MODE_COLORS["primary"]};
            color: ${DARK_MODE_COLORS["text-inverted"]};
        }
    `}
`
