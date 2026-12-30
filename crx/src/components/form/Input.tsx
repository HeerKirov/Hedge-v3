import React, { useEffect, useRef, useState } from "react"
import { styled, css } from "styled-components"
import { useWatch } from "@/utils/reactivity"
import { CSS_COLORS, ELEMENT_HEIGHTS, FONT_SIZES, FunctionalColors, RADIUS_SIZES, ThemeColors } from "@/styles"
import { dates } from "@/utils/primitives"

interface InputProps {
    value?: string | null | undefined
    type?: "text" | "password" | "number" | "textarea"
    size?: "small" | "std" | "large"
    textAlign?: "left" | "center" | "right"
    maxHeight?: string
    minHeight?: string
    rows?: number
    theme?: "std" | "underline"
    borderColor?: ThemeColors | FunctionalColors
    width?: string
    placeholder?: string
    disabled?: boolean
    updateOnInput?: boolean
    autoFocus?: boolean
    onUpdateValue?(value: string): void
    onKeydown?(e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void
    onEnter?(e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void
    onBlur?(e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>): void
    onFocus?(e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>): void
}

interface DateInputProps {
    value?: Date
    onUpdateValue?(value: Date | undefined): void
    mode?: "date" | "datetime"
    theme?: "std" | "underline"
    placeholder?: string
    borderColor?: ThemeColors | FunctionalColors
    errorBorderColor?: ThemeColors | FunctionalColors
    size?: "small" | "std" | "large"
    textAlign?: "left" | "center" | "right"
    width?: string
    disabled?: boolean
    autoFocus?: boolean
}

export const Input = React.forwardRef(function (props: InputProps, ref: React.ForwardedRef<HTMLElement>) {
    const { type, size, width, textAlign, theme, borderColor, placeholder, disabled, value, onUpdateValue } = props

    //输入法合成器防抖
    const compositionRef = useRef(false)
    const onCompositionstart = () => compositionRef.current = true
    const onCompositionend = () => compositionRef.current = false

    //自动聚焦
    const localRef = useRef<HTMLElement | null>(undefined)
    const setRef = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
        if(ref !== null) {
            if(typeof ref === "function") ref(el)
            else ref.current = el
        }
        if(props.autoFocus) {
            localRef.current = el
        }
    }
    if(props.autoFocus) {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        useEffect(() => { localRef.current?.focus() }, [])
    }

    if(props.updateOnInput) {
        const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onUpdateValue?.(e.target.value)

        const onKeydown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            if(!compositionRef.current) {
                props.onKeydown?.(e)
                if(e.code === "Enter" && !e.ctrlKey && !e.altKey) {
                    props.onEnter?.(e)
                }
            }
        }
    
        if(type === "textarea") {
            return <StyledTextarea ref={setRef} 
                $size={size ?? "std"} $width={width} $textAlign={textAlign} $theme={theme} $borderColor={borderColor}
                $maxHeight={props.maxHeight} $minHeight={props.minHeight} rows={props.rows}
                disabled={disabled} placeholder={placeholder} value={value ?? undefined} 
                onChange={onChange} onKeyDown={onKeydown} onBlur={props.onBlur} onFocus={props.onFocus}
                onCompositionStart={onCompositionstart} onCompositionEnd={onCompositionend}/>
        }else{
            return <StyledInput ref={setRef} 
                $size={size ?? "std"} $width={width} $textAlign={textAlign} $theme={theme} $borderColor={borderColor}
                type={type ?? "text"} disabled={disabled} placeholder={placeholder} value={value ?? undefined} 
                onChange={onChange} onKeyDown={onKeydown} onBlur={props.onBlur} onFocus={props.onFocus}
                onCompositionStart={onCompositionstart} onCompositionEnd={onCompositionend}/>
        }
    }else{
        // eslint-disable-next-line react-hooks/rules-of-hooks
        const [text, setText] = useState<string>(props.value ?? "")

        // eslint-disable-next-line react-hooks/rules-of-hooks
        useWatch(() => setText(props.value ?? ""), [props.value ?? ""])

        const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText(e.target.value)

        const onKeydown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            if(!compositionRef.current) {
                props.onKeydown?.(e)
                if(e.code === "Enter" && !e.ctrlKey && !e.altKey) {
                    props.onEnter?.(e)
                    //在按下Enter时，主动触发updateValue
                    if(type !== "textarea") props.onUpdateValue?.(text)
                }
            }
        }
    
        const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            onUpdateValue?.(text)
            props.onBlur?.(e)
        }

        if(type === "textarea") {
            return <StyledTextarea ref={setRef} 
                $size={size ?? "std"} $width={width} $textAlign={textAlign} $theme={theme} $borderColor={borderColor}
                $maxHeight={props.maxHeight} $minHeight={props.minHeight} rows={props.rows}
                disabled={disabled} placeholder={placeholder} value={text} 
                onChange={onChange} onBlur={onBlur} onKeyDown={onKeydown} 
                onCompositionStart={onCompositionstart} onCompositionEnd={onCompositionend}/>
        }else{
            return <StyledInput ref={setRef} 
                $size={size ?? "std"} type={type ?? "text"} $width={width} $textAlign={textAlign} $theme={theme} $borderColor={borderColor}
                disabled={disabled} placeholder={placeholder} value={text} 
                onChange={onChange} onBlur={onBlur} onKeyDown={onKeydown} 
                onCompositionStart={onCompositionstart} onCompositionEnd={onCompositionend}/>
        }
    }
})

export const DateInput = React.memo(function (props: DateInputProps) {
    const { value, onUpdateValue, mode = "datetime", placeholder = mode === "date" ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm:SS", borderColor, errorBorderColor = "danger", ...attrs } = props

    const [text, setText] = useState(() => value !== undefined ? (mode === "date" ? dates.toFormatDate(value) : dates.toFormatDateTime(value)) : "")

    const [error, setError] = useState(false)

    useWatch(() => setText(value !== undefined ? (mode === "date" ? dates.toFormatDate(value) : dates.toFormatDateTime(value)) : ""), [value])

    const submitValue = () => {
        const trimed = text.trim()
        if("today" === trimed.toLowerCase()) {
            props.onUpdateValue?.(mode === "date" ? new Date() : new Date(new Date().setHours(0, 0, 0, 0)))
            if(error) setError(false)
        }else if(trimed) {
            const d = mode === "date" ? new Date(`${trimed} 00:00:00`) : new Date(trimed)
            if(isNaN(d.getTime())) {
                if(!error) setError(true)
            }else{
                props.onUpdateValue?.(d)
                if(error) setError(false)
            }
        }else{
            props.onUpdateValue?.(undefined)
        }
    }

    return <Input {...attrs} placeholder={placeholder} borderColor={error ? errorBorderColor : borderColor} value={text} onUpdateValue={setText} onBlur={submitValue} onEnter={submitValue} updateOnInput/>
})

interface StyledCSSProps {
    $size: "small" | "std" | "large"
    $width?: string
    $textAlign?: "left" | "center" | "right"
    $theme?: "std" | "underline"
    $borderColor?: ThemeColors | FunctionalColors
}

interface TextareaProps {
    $maxHeight?: string
    $minHeight?: string
}

const StyledCSS = css<StyledCSSProps>`
    text-rendering: auto;
    letter-spacing: normal;
    word-spacing: normal;
    text-transform: none;
    text-indent: 0;
    text-shadow: none;
    justify-content: flex-start;
    -webkit-rtl-ordering: logical;
    box-sizing: border-box;
    outline: none;
    vertical-align: middle;
    align-items: center;
    display: inline-flex;
    line-height: 1.2;
    color: ${CSS_COLORS["text"]};
    font-size: ${p => FONT_SIZES[p.$size]};
    height: ${p => ELEMENT_HEIGHTS[p.$size]};
    transition: border-color var(--duration-fast) var(--ease-std), box-shadow var(--duration-fast) var(--ease-std), background-color var(--duration-fast) var(--ease-std);
    &::placeholder {
        color: ${CSS_COLORS["secondary-text"]};
    }
    ${p => p.$textAlign && css`text-align: ${p.$textAlign};`}
    ${p => p.$width && css` width: ${() => p.$width}; `}
    ${p => p.$theme === "underline" ? css`
        border-top-right-radius: ${RADIUS_SIZES["std"]};
        border-top-left-radius: ${RADIUS_SIZES["std"]};
        border-width: 0 0 1px 0;
        border-style: solid;
        border-color: ${CSS_COLORS[p.$borderColor ?? "border"]};
        background-color: transparent;
        &:focus {
            border-bottom-color: ${CSS_COLORS["primary"]};
            background-color: ${CSS_COLORS["fill-hover"]};
        }
        &[disabled] {
            color: ${CSS_COLORS["secondary-text"]};
        }
    ` : css`
        border-radius: ${RADIUS_SIZES["std"]};
        border: 1px solid ${CSS_COLORS[p.$borderColor ?? "border"]};
        background-color: ${CSS_COLORS["block"]};
        &:hover:not([disabled]):not(:focus) {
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
    `}
`

const StyledInput = styled.input<StyledCSSProps>`
    ${StyledCSS};
    padding: 0 calc(0.8em - 1px);
    &::-webkit-outer-spin-button, 
    &::-webkit-inner-spin-button {
        -webkit-appearance: none;
    }
`

const StyledTextarea = styled.textarea<StyledCSSProps & TextareaProps>`
    ${StyledCSS};
    padding: calc(0.6em - 1px) calc(0.85em - 1px);
    resize: vertical;
    &:not([rows]) {
        max-height: ${p => p.$maxHeight ?? "40em"};
        min-height: ${p => p.$minHeight ?? "6em"};
    }
    &[rows] {
        height: initial;
        ${p => p.$maxHeight && css`max-height: ${p.$maxHeight};`}
        ${p => p.$minHeight && css`min-height: ${p.$minHeight};`}
    }
`
