import React, { useEffect, useRef } from "react"
import { styled } from "styled-components"
import { CSS_COLORS, ELEMENT_HEIGHTS, FONT_SIZES, RADIUS_SIZES } from "@/styles"

interface SelectProps<T> {
    value?: T
    items?: {label: string, value: T}[]
    onUpdateValue?(value: T, index: number): void
    size?: "small" | "std" | "large"
    disabled?: boolean
}

export function Select<T>(props: SelectProps<T>) {
    const selectDom = useRef<HTMLSelectElement | null>(null)

    const changed = (e: React.ChangeEvent<HTMLSelectElement>) => {
        if(props.items !== undefined && props.onUpdateValue) {
            const idx = e.target.selectedIndex
            const value = props.items[idx]?.value
            if(value !== undefined) {
                props.onUpdateValue(value, idx)
            }
        }
    }

    useEffect(() => {
        if(selectDom.current !== null && props.items !== undefined && props.items.length > 0 && props.value !== undefined) {
            const idx = props.items.findIndex(item => item.value === props.value)
            if(idx >= 0) selectDom.current.selectedIndex = idx
        }
    }, [props.items, props.value])

    return <StyledSelect ref={selectDom} $size={props.size ?? "std"} disabled={props.disabled} onChange={changed}>
        {props.items?.map(item => <option key={`${item.value}`} value={`${item.value}`}>{item.label}</option>)}
    </StyledSelect>
}

const StyledSelect = styled.select<{ $size: "small" | "std" | "large" }>`
    display: inline-block;
    outline: none;
    vertical-align: middle;
    line-height: 1.2;
    font-size: ${p => FONT_SIZES[p.$size]};
    height: ${p => ELEMENT_HEIGHTS[p.$size]};
    padding: 0 0.75em;
    border: 1px solid ${CSS_COLORS["border"]};
    border-radius: ${RADIUS_SIZES["std"]};
    color: ${CSS_COLORS["text"]};
    background-color: ${CSS_COLORS["block"]};
    font-family: inherit;
    transition: border-color var(--duration-fast) var(--ease-std), box-shadow var(--duration-fast) var(--ease-std);
    &:hover:not([disabled]) {
        border-color: color-mix(in srgb, ${CSS_COLORS["text"]} 22%, transparent);
    }
    &:focus {
        border-color: ${CSS_COLORS["primary"]};
        box-shadow: var(--focus-ring);
    }
    &[disabled] {
        color: ${CSS_COLORS["secondary-text"]};
        background-color: ${CSS_COLORS["fill-hover"]};
    }
`
