import { createContext, memo, RefObject, useCallback, useContext, useMemo, useRef, useState } from "react"
import styled, { css } from "styled-components"
import { Button, Icon, LayouttedDiv } from "@/components/universal"
import { useBookmarkPopupState } from "@/hooks/data"
import { BookmarkParent, BookmarkTreeNode } from "@/hooks/bookmark"
import { useOutsideClick } from "@/utils/sensors"
import { CSS_COLORS, RADIUS_SIZES, SPACINGS } from "@/styles"

interface BookmarkFolderSelectorProps {
    parent: BookmarkParent | undefined
    tree: BookmarkTreeNode[]
    indexedRef: RefObject<Record<string, BookmarkTreeNode | undefined>>
    disabled?: boolean
    blockedIds?: Set<string>
    onUpdateParent: (parent: BookmarkParent) => void
}

export const BookmarkFolderSelector = memo(function BookmarkFolderSelector(props: BookmarkFolderSelectorProps) {
    const [visible, setVisible] = useState(false)

    const open = useCallback(() => {
        if(!props.disabled) {
            setVisible(true)
        }
    }, [props.disabled])
    const close = useCallback(() => setVisible(false), [])

    return <>
        <FolderSelectorButton mode="border" align="left" disabled={props.disabled} onClick={open}>
            <Icon icon="folder" mr={1}/>{props.parent?.title ?? "(无目录)"}
        </FolderSelectorButton>
        {visible && <FolderSelectorPopup
            selectedId={props.parent?.id}
            tree={props.tree}
            indexedRef={props.indexedRef}
            blockedIds={props.blockedIds}
            onClose={close}
            onSelect={props.onUpdateParent}
        />}
    </>
})

const FolderSelectorPopup = memo(function FolderSelectorPopup(props: {
    selectedId: string | undefined
    tree: BookmarkTreeNode[]
    indexedRef: RefObject<Record<string, BookmarkTreeNode | undefined>>
    blockedIds?: Set<string>
    onSelect: (node: BookmarkTreeNode) => void
    onClose: () => void
}) {
    const { selectedId, onClose, onSelect: onSelectEmit } = props

    const { collapseState, setCollapseState } = useBookmarkPopupState(selectedId, props.indexedRef)

    const divRef = useRef<HTMLDivElement>(null)

    useOutsideClick(divRef, onClose, true)

    const onSelect = useCallback((node: BookmarkTreeNode) => {
        if(props.blockedIds?.has(node.id)) {
            return
        }
        onSelectEmit(node)
        onClose()
    }, [onSelectEmit, onClose, props.blockedIds])

    return <BookmarkPopupContext.Provider value={useMemo(() => ({collapseState, setCollapseState}), [collapseState, setCollapseState])}>
        <FolderSelectorPopupDiv ref={divRef}>
            {props.tree.map(child => <FolderSelectorNode key={child.id} node={child} layer={0} selectedId={selectedId} blockedIds={props.blockedIds} onSelect={onSelect}/>)}
        </FolderSelectorPopupDiv>
    </BookmarkPopupContext.Provider>
})

const FolderSelectorNode = memo(function FolderSelectorNode(props: {
    node: BookmarkTreeNode
    layer: number
    selectedId: string | undefined
    blockedIds?: Set<string>
    onSelect: (node: BookmarkTreeNode) => void
}) {
    const { node, layer, selectedId, onSelect } = props

    const { collapseState, setCollapseState } = useContext(BookmarkPopupContext)

    const isOpen = collapseState[node.id] === "OPEN" || collapseState[node.id] === "TEMP_OPEN"
    const blocked = props.blockedIds?.has(node.id) ?? false

    const toggleOpen = useCallback(() => setCollapseState(node.id, !isOpen), [node.id, isOpen, setCollapseState])

    return <>
        <FolderSelectorNodeDiv $layer={layer} $selected={selectedId === node.id} $disabled={blocked}>
            <LayouttedDiv color={node.children.length > 0 ? undefined : "tertiary"} onClick={toggleOpen}>
                <Icon icon={node.children.length > 0 && isOpen ? "caret-down" : "caret-right"} mr={1}/>
            </LayouttedDiv>
            <div onClick={() => !blocked && onSelect(node)}>{node.title}</div>
        </FolderSelectorNodeDiv>
        {isOpen && node.children.map(child => <FolderSelectorNode key={child.id} node={child} layer={layer + 1} selectedId={selectedId} blockedIds={props.blockedIds} onSelect={onSelect}/>)}
    </>
})

const BookmarkPopupContext = createContext<{collapseState: Record<string, "OPEN" | "CLOSED" | "TEMP_OPEN">, setCollapseState: (id: string, value: boolean) => void}>({collapseState: {}, setCollapseState: () => {}})

const FolderSelectorButton = styled(Button)`
    min-width: 0;
    flex: 1 1 auto;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`

const FolderSelectorPopupDiv = styled.div`
    position: absolute;
    z-index: 10;
    top: ${SPACINGS[2]};
    right: ${SPACINGS[2]};
    min-width: 10em;
    max-width: calc(100vw - ${SPACINGS[4]});
    min-height: 4em;
    max-height: 80vh;
    overflow-y: auto;
    border-radius: ${RADIUS_SIZES["large"]};
    padding: ${SPACINGS[1]};
    background-color: ${CSS_COLORS["block"]};
    box-shadow: var(--shadow-overlay);
`

const FolderSelectorNodeDiv = styled.div<{ $layer: number, $selected: boolean, $disabled: boolean }>`
    display: flex;
    justify-content: space-between;
    opacity: ${p => p.$disabled ? 0.45 : 1};
    border-radius: ${RADIUS_SIZES["small"]};
    ${p => p.$selected && css`
        background-color: color-mix(in srgb, ${CSS_COLORS["primary"]} 14%, transparent);
        color: ${CSS_COLORS["primary"]};
    `}
    &:hover {
        background-color: ${p => p.$selected ? `color-mix(in srgb, ${CSS_COLORS["primary"]} 14%, transparent)` : CSS_COLORS["fill-hover"]};
    }

    > div:first-child {
        padding: ${SPACINGS[1]} 0 ${SPACINGS[1]} ${p => p.$layer + 0.25}rem;
        flex: 0 0 auto;
    }
    > div:last-child {
        padding: ${SPACINGS[1]};
        width: 100%;
        cursor: ${p => p.$disabled ? "not-allowed" : "pointer"};
        &:hover {
            color: ${p => p.$selected ? CSS_COLORS["primary"] : CSS_COLORS["text"]};
        }
    }
`
