import React, { ReactNode } from "react"
import { css, styled } from "styled-components"
import { IconProp } from "@fortawesome/fontawesome-svg-core"
import { CSS_COLORS, ELEMENT_HEIGHTS, FONT_SIZES, MarginCSS, RADIUS_SIZES, SPACINGS, ThemeColors } from "@/styles"
import { Icon } from "./Icon"
import { Separator } from "./Styled"

interface ButtonProps extends React.HTMLAttributes<HTMLButtonElement> {
    mode?: "transparent" | "filled" | "border" | "light"
    type?: ThemeColors
    size?: "tiny" | "std" | "small" | "large"
    align?: "left" | "center" | "right"
    square?: boolean
    round?: boolean
    width?: string
    disabled?: boolean
    onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
    onContextMenu?: (e: React.MouseEvent<HTMLButtonElement>) => void
    children?: ReactNode
}

interface SeparatorButton extends React.HTMLAttributes<HTMLButtonElement> {
    margin?: number | [number, number] | [number, number, number, number]
    spacing?: number
    icon?: IconProp
    text?: string
    disabled?: boolean
    onClick?: () => void
}

interface AnchorProps {
    disabled?: boolean
    onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void
    children?: ReactNode
}

export function Button(props: ButtonProps) {
    const { mode, type, size, align, square, round, width, disabled, onClick, onContextMenu, children, ...attrs } = props
    return <StyledButton {...attrs} $mode={mode} $align={align} $type={type} $size={size} $square={square} $round={round} $width={width} disabled={disabled} onClick={onClick} onContextMenu={onContextMenu}>
        {children}
    </StyledButton>
}

export function SeparatorButton(props: SeparatorButton) {
    const { spacing, margin, icon, text, disabled, onClick, ...attrs } = props
    return <StyledSeparatorButton {...attrs} $margin={margin} $spacing={spacing ?? 2} disabled={disabled} onClick={onClick}>
        <Separator direction="horizontal"/>
        <span>
            {icon !== undefined && <Icon icon={icon} mr={text !== undefined ? 2 : 0}/>}
            {text}
        </span>
        <Separator direction="horizontal"/>
    </StyledSeparatorButton>
}

export function Anchor(props: AnchorProps) {
    const { onClick, disabled, children } = props
    return <StyledAnchor $disabled={disabled} onClick={!disabled ? onClick : undefined}>{children}</StyledAnchor>
}

const StyledButton = styled.button<{
    $mode?: "transparent" | "filled" | "border" | "light"
    $type?: ThemeColors
    $size?: "tiny" | "std" | "small" | "large"
    $align?: "left" | "center" | "right"
    $square?: boolean
    $round?: boolean
    $width?: string
}>`
    box-sizing: border-box;
    vertical-align: middle;
    padding: 0 ${p => p.$square ? "0" : "0.9em"};
    gap: ${SPACINGS[1]};
    border-radius: ${p => p.$round ? RADIUS_SIZES["round"] : p.$size === "tiny" ? RADIUS_SIZES["small"] : RADIUS_SIZES["std"]};
    font-size: ${p => FONT_SIZES[p.$size ?? "std"]};
    height: ${p => ELEMENT_HEIGHTS[p.$size ?? "std"]};
    line-height: ${p => ELEMENT_HEIGHTS[p.$size ?? "std"]};
    transition: background-color var(--duration-fast) var(--ease-std), color var(--duration-fast) var(--ease-std), box-shadow var(--duration-fast) var(--ease-std), filter var(--duration-fast) var(--ease-std);
    ${p => p.$square ? css`
        width: ${ELEMENT_HEIGHTS[p.$size ?? "std"]};
        flex-shrink: 0;
        flex-grow: 0;
    ` : p.$width ? css`
        width: ${p.$width};
    ` : null}
    ${p => p.$align === "left" ? css`
        justify-content: flex-start;
        text-align: left;
    ` : p.$align === "right" ? css`
        justify-content: flex-end;
        text-align: right;
    ` : p.$align ? css`
        text-align: ${p.$align};
    ` : null}
    ${p => p.$mode === "filled" ? css`
        color: ${CSS_COLORS["text-inverted"]};
        background-color: ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["primary"]};
        &:hover:not([disabled]) {
            filter: brightness(1.06);
        }
        &:active:not([disabled]) {
            filter: brightness(0.96);
        }
        &[disabled] {
            opacity: 0.45;
            filter: none;
        }
        ${p.$type === "warning" ? css`
            @media (prefers-color-scheme: dark) {
                color: #1d1d1f;
            }
        ` : null}
    ` : p.$mode === "light" ? css`
        color: ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["primary"]};
        background-color: color-mix(in srgb, ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["primary"]} 14%, transparent);
        &:hover:not([disabled]) {
            background-color: color-mix(in srgb, ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["primary"]} 20%, transparent);
        }
        &:active:not([disabled]) {
            background-color: color-mix(in srgb, ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["primary"]} 28%, transparent);
        }
        &[disabled] {
            color: ${CSS_COLORS["secondary-text"]};
        }
    ` : p.$mode === "border" ? css`
        background-color: ${CSS_COLORS["block"]};
        border: solid 1px ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["border"]};
        color: ${p.$type ? CSS_COLORS[p.$type] : CSS_COLORS["text"]};
        &:hover:not([disabled]) {
            background-color: ${CSS_COLORS["fill-hover"]};
        }
        &:active:not([disabled]) {
            background-color: ${CSS_COLORS["fill-active"]};
        }
        &[disabled] {
            color: ${CSS_COLORS["secondary-text"]};
        }
    ` : css`
        background-color: transparent;
        &:hover:not([disabled]) {
            background-color: ${p.$type ? `color-mix(in srgb, ${CSS_COLORS[p.$type]} 16%, transparent)` : CSS_COLORS["fill-hover"]};
        }
        &:active:not([disabled]) {
            background-color: ${p.$type ? `color-mix(in srgb, ${CSS_COLORS[p.$type]} 24%, transparent)` : CSS_COLORS["fill-active"]};
        }
        ${p.disabled ? css`
            color: ${CSS_COLORS["secondary-text"]};
        ` : p.$type ? css`
            color: ${CSS_COLORS[p.$type]};
        ` : null};
    `}
`

const StyledSeparatorButton = styled(Button)<{ $spacing: number, $margin?: number | [number, number] | [number, number, number, number] }>`
    width: 100%;
    line-height: initial;
    height: calc(${p => SPACINGS[p.$spacing]} * 2 + 1px);
    padding: 0;
    ${MarginCSS};
    display: flex;
    flex-wrap: nowrap;
    justify-content: stretch;
    align-items: center;
    > div {
        flex: 1 1 auto;
    }
    > span {
        flex: 1 0 auto;
        margin: 0 ${SPACINGS[2]};
        > svg {
            transform: translateY(1px);
        }
    }
`

export const StyledAnchor = styled.a<{ $disabled?: boolean }>`
    user-select: none;
    cursor: ${p => p.$disabled ? "default" : "pointer"};
    color: ${p => CSS_COLORS[p.$disabled ? "secondary" : "primary"]};
`
