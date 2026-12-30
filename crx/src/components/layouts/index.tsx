import { ReactNode, useState } from "react"
import { styled, css } from "styled-components"
import { Anchor, Icon, LayouttedDiv, Layoutted } from "@/components/universal"
import { CSS_COLORS, SPACINGS } from "@/styles"

interface StandardSideLayoutProps {
    left?: ReactNode
    top?: ReactNode
    content?: ReactNode
    bottom?: ReactNode
    contentPadding?: number
    bottomPadding?: number
}

interface MiddleLayoutProps {
    left?: ReactNode
    middle?: ReactNode
    right?: ReactNode
}

interface AspectGridProps<T> {
    items?: T[] | null
    columnNum?: number
    aspect?: number
    spacing?: number
    children?(item: T, index: number): ReactNode
}

export function StandardSideLayout(props: StandardSideLayoutProps) {
    return <StandardSideLayoutRootDiv>
        <StandardSideLayoutLeftDiv>
            {props.left}
        </StandardSideLayoutLeftDiv>
        <StandardSideLayoutTopDiv>
            {props.top}
        </StandardSideLayoutTopDiv>
        <StandardSideLayoutContentDiv $rightVisible={!!props.bottom} $padding={props.contentPadding}>
            {props.content}
        </StandardSideLayoutContentDiv>
        {!!props.bottom && <StandardSideLayoutBottomDiv $padding={props.bottomPadding}>
            {props.bottom}
        </StandardSideLayoutBottomDiv>}
    </StandardSideLayoutRootDiv>
}

export function MiddleLayout(props: MiddleLayoutProps) {
    return <MiddleLayoutRootDiv>
        <MiddleLayoutContainer>
            {props.left}
        </MiddleLayoutContainer>
        {props.middle && <MiddleLayoutContainer>
            {props.middle}
        </MiddleLayoutContainer>}
        <MiddleLayoutContainer>
            {props.right}
        </MiddleLayoutContainer>
    </MiddleLayoutRootDiv>
}

export function AspectGrid<T>(props: AspectGridProps<T>) {
    return <AspectGridRootDiv $spacing={props.spacing} $column={props.columnNum ?? 1} $aspect={props.aspect ?? 1}>
        {props.items?.map((item, index) => (
            <AspectGridItemDiv key={index}>
                <div>
                    {props.children?.(item, index)}
                </div>
            </AspectGridItemDiv>
        ))}
    </AspectGridRootDiv>
}

export function CollapsePanel(props: { title?: ReactNode, prefix?: ReactNode, children?: ReactNode, panel?: Layoutted } & Layoutted) {
    const { title, children, prefix, panel, ...attrs } = props
    const [showDetails, setShowDetails] = useState(false)

    return <LayouttedDiv {...attrs}>
        <LayouttedDiv display="inline-block">
            {prefix}
            <Anchor onClick={() => setShowDetails(v => !v)}>
                <CollapsePanelStyledIconDiv><Icon icon={showDetails ? "caret-down" : "caret-right"}/></CollapsePanelStyledIconDiv>
                {title}
            </Anchor>
        </LayouttedDiv>
        {showDetails && <LayouttedDiv {...panel}>{children}</LayouttedDiv>}
    </LayouttedDiv>
}

const CollapsePanelStyledIconDiv = styled.div`
    display: inline-block;
    width: 10px;
    margin-right: ${SPACINGS[1]};
`

const StandardSideLayoutRootDiv = styled.div`
    position: fixed;
    width: 100%;
    height: 100%;
    display: grid;
    grid-template-columns: 200px 1fr;
    grid-template-rows: 44px 1fr 300px;
`

const StandardSideLayoutLeftDiv = styled.div`
    grid-column-start: 1;
    grid-row-start: 1;
    grid-row-end: 4;
    padding: ${SPACINGS[2]};
    box-sizing: border-box;
    overflow-y: auto;
    background-color: ${CSS_COLORS["sidebar"]};
    box-shadow: inset calc(-1 * var(--hairline)) 0 0 ${CSS_COLORS["separator"]};
`

const StandardSideLayoutTopDiv = styled.div`
    grid-column-start: 2;
    grid-row-start: 1;
    padding: ${SPACINGS[1]} ${SPACINGS[3]};
    background-color: ${CSS_COLORS["background"]};
    box-shadow: inset 0 calc(-1 * var(--hairline)) 0 ${CSS_COLORS["separator"]};
`

const StandardSideLayoutContentDiv = styled.div<{ $rightVisible: boolean, $padding?: number }>`
    grid-column-start: 2;
    grid-row-start: 2;
    grid-row-end: ${p => p.$rightVisible ? 3 : 4};
    overflow-y: auto;
    background-color: ${CSS_COLORS["background"]};
    ${p => p.$padding && css`padding: ${SPACINGS[p.$padding]};` }
`

const StandardSideLayoutBottomDiv = styled.div<{ $padding?: number }>`
    grid-column-start: 2;
    grid-row-start: 3;
    ${p => p.$padding && css`padding: ${SPACINGS[p.$padding]};` }
    background-color: ${CSS_COLORS["background"]};
    box-shadow: inset 0 var(--hairline) 0 ${CSS_COLORS["separator"]};
`

const MiddleLayoutRootDiv = styled.div`
    display: flex;
    flex-wrap: nowrap;
    justify-content: space-between;
    width: 100%;
    height: 100%;
`

const MiddleLayoutContainer = styled.div`
    align-items: center;
    min-width: 1rem;
    display: flex;
    flex-wrap: nowrap;
    &:not(:empty) {
        min-width: 8rem;
    }
    &:first-child {
        justify-content: flex-start;
    }
    &:last-child {
        justify-content: flex-end;
    }
    &:not(:first-child):not(:last-child) {
        justify-content: center;
        min-width: 50%;
        max-width: 75%
    }
`

const AspectGridRootDiv = styled.div<{ $spacing?: number, $column: number, $aspect: number }>`
    --var-column-num: ${p => p.$column};
    --var-aspect: ${p => p.$aspect};
    --var-gap: ${p => p.$spacing ? SPACINGS[p.$spacing] : "0px"};
    display: flex;
    flex-wrap: wrap;
    ${p => p.$spacing && css`gap: ${SPACINGS[p.$spacing]};` }
`

const AspectGridItemDiv = styled.div`
    position: relative;
    height: 0;
    width: calc((100% - (var(--var-column-num) - 1) * var(--var-gap)) / var(--var-column-num));
    padding-bottom: calc((100% - (var(--var-column-num) - 1) * var(--var-gap)) / var(--var-column-num) / var(--var-aspect));
    > div {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        > img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: center;
            border-radius: 8px;
        }
    }
`