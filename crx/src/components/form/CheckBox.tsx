import { ReactNode } from "react"
import { styled } from "styled-components"
import { CSS_COLORS } from "@/styles"

interface CheckBoxProps {
    checked?: boolean
    onUpdateChecked?(checked: boolean): void
    disabled?: boolean
    children?: ReactNode
}

interface RadioProps {
    checked?: boolean
    onUpdateChecked?(): void
    disabled?: boolean
    children?: ReactNode
}

interface RadioGroupProps<T> {
    items?: {label: string, value: T, disabled?: boolean}[]
    value?: T
    onUpdateValue?(value: T): void
}

export function CheckBox(props: CheckBoxProps) {
    const { checked, onUpdateChecked, disabled, children } = props

    return <StyledCheckBoxLabel $disabled={disabled ?? false}>
        <input type="checkbox" disabled={disabled} checked={checked} onChange={e => onUpdateChecked?.(e.target.checked)}/>
        {children}
    </StyledCheckBoxLabel>
}

export function Radio(props: RadioProps) {
    return <StyledCheckBoxLabel $disabled={props.disabled ?? false}>
        <input type="radio" disabled={props.disabled} checked={props.checked} onChange={() => props.onUpdateChecked?.()}/>
        {props.children}
    </StyledCheckBoxLabel>
}

export function RadioGroup<T>(props: RadioGroupProps<T>) {
    return <>
        {props.items?.map(item => <Radio key={`${item.value}`} checked={item.value === props.value} disabled={item.disabled} onUpdateChecked={() => props.onUpdateValue?.(item.value)}>{item.label}</Radio>)}
    </>
}

const StyledCheckBoxLabel = styled.label<{ $disabled: boolean }>`
    cursor: ${p => p.$disabled ? "default" : "pointer"};
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    line-height: 1.2;
    position: relative;
    opacity: ${p => p.$disabled ? 0.5 : 1};
    input[type=checkbox] {
        appearance: none;
        cursor: ${p => p.$disabled ? "default" : "pointer"};
        flex: 0 0 auto;
        width: 16px;
        height: 16px;
        margin: 0;
        border-radius: 5px;
        border: 1.5px solid ${CSS_COLORS["border"]};
        background-color: ${CSS_COLORS["block"]};
        transition: background-color var(--duration-fast) var(--ease-std), border-color var(--duration-fast) var(--ease-std);
        &:checked {
            border-color: ${CSS_COLORS["primary"]};
            background-color: ${CSS_COLORS["primary"]};
            background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' d='M3.5 8.5 6.5 11.5 12.5 4.5'/></svg>");
            background-size: 12px 12px;
            background-position: center;
            background-repeat: no-repeat;
        }
        &:focus-visible {
            box-shadow: var(--focus-ring);
        }
    }
    input[type=radio] {
        appearance: none;
        cursor: ${p => p.$disabled ? "default" : "pointer"};
        flex: 0 0 auto;
        width: 16px;
        height: 16px;
        margin: 0;
        border-radius: 999px;
        border: 1.5px solid ${CSS_COLORS["border"]};
        background-color: ${CSS_COLORS["block"]};
        &:checked {
            border-color: ${CSS_COLORS["primary"]};
            box-shadow: inset 0 0 0 4px ${CSS_COLORS["primary"]};
        }
        &:focus-visible {
            box-shadow: var(--focus-ring);
        }
    }
`
