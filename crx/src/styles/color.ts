import { maps } from "@/utils/primitives"

export const BASIC_COLOR_NAMES = ["green", "blue", "skyblue", "teal", "cyan", "yellow", "red", "orange", "pink", "deeppink", "tea", "brown"] as const

export const THEME_COLOR_NAMES = ["primary", "info", "success", "warning", "danger", "link", "secondary", "tertiary"] as const

const FUNCTIONAL_COLOR_NAMES = ["background", "block", "sidebar", "grouped", "border", "separator", "text", "text-inverted", "secondary-text", "fill-hover", "fill-active", "overlay"] as const

export type BasicColors = typeof BASIC_COLOR_NAMES[number]

export type ThemeColors = typeof THEME_COLOR_NAMES[number]

export type FunctionalColors = typeof FUNCTIONAL_COLOR_NAMES[number]

export type ColorNames = FunctionalColors | ThemeColors | BasicColors

type InvertedBasicColors = `${BasicColors}-inverted`

// 基本颜色定义，与前端 1.0 色板一致
const BASIC_COLOR_DEFINITIONS: Record<BasicColors, string> = {
    "green": "#248a3d",
    "blue": "#0071e3",
    "skyblue": "#0077b6",
    "teal": "#0f766e",
    "cyan": "#0e7490",
    "yellow": "#a16207",
    "red": "#d70015",
    "orange": "#c2410c",
    "pink": "#be185d",
    "deeppink": "#9d174d",
    "tea": "#5c5e4e",
    "brown": "#7c4a2d",
}

const BASIC_COLOR_INVERTED_DEFINITIONS: Record<InvertedBasicColors, string> = {
    "green-inverted": "#30d158",
    "blue-inverted": "#0a84ff",
    "skyblue-inverted": "#64d2ff",
    "teal-inverted": "#40c8c0",
    "cyan-inverted": "#5ac8d8",
    "yellow-inverted": "#ffd60a",
    "red-inverted": "#ff453a",
    "orange-inverted": "#ff9f0a",
    "pink-inverted": "#ff375f",
    "deeppink-inverted": "#ff2d92",
    "tea-inverted": "#c7c9b0",
    "brown-inverted": "#c4a484",
}

const LIGHT_FUNCTIONAL_COLORS: Record<FunctionalColors, string> = {
    "background": "#ffffff",
    "block": "#ffffff",
    "sidebar": "#f5f5f7",
    "grouped": "#f5f5f7",
    "text": "#1d1d1f",
    "text-inverted": "#ffffff",
    "secondary-text": "#6e6e73",
    "border": "rgba(60, 60, 67, 0.12)",
    "separator": "rgba(0, 0, 0, 0.10)",
    "fill-hover": "rgba(0, 0, 0, 0.05)",
    "fill-active": "rgba(0, 0, 0, 0.08)",
    "overlay": "rgba(0, 0, 0, 0.28)",
}

const DARK_FUNCTIONAL_COLORS: Record<FunctionalColors, string> = {
    "background": "#1c1c1e",
    "block": "#3a3a3c",
    "sidebar": "#2c2c2e",
    "grouped": "#2c2c2e",
    "text": "#f5f5f7",
    "text-inverted": "#ffffff",
    "secondary-text": "#98989d",
    "border": "rgba(255, 255, 255, 0.12)",
    "separator": "rgba(255, 255, 255, 0.12)",
    "fill-hover": "rgba(255, 255, 255, 0.08)",
    "fill-active": "rgba(255, 255, 255, 0.12)",
    "overlay": "rgba(0, 0, 0, 0.52)",
}

const LIGHT_THEME_COLORS: Record<ThemeColors, string> = {
    "primary": BASIC_COLOR_DEFINITIONS.blue,
    "info": BASIC_COLOR_DEFINITIONS.skyblue,
    "success": BASIC_COLOR_DEFINITIONS.green,
    "warning": BASIC_COLOR_DEFINITIONS.yellow,
    "danger": BASIC_COLOR_DEFINITIONS.red,
    "link": BASIC_COLOR_DEFINITIONS.blue,
    "secondary": "#6e6e73",
    "tertiary": "#e5e5ea",
}

const DARK_THEME_COLORS: Record<ThemeColors, string> = {
    "primary": BASIC_COLOR_INVERTED_DEFINITIONS["blue-inverted"],
    "info": BASIC_COLOR_INVERTED_DEFINITIONS["skyblue-inverted"],
    "success": BASIC_COLOR_INVERTED_DEFINITIONS["green-inverted"],
    "warning": BASIC_COLOR_INVERTED_DEFINITIONS["yellow-inverted"],
    "danger": BASIC_COLOR_INVERTED_DEFINITIONS["red-inverted"],
    "link": BASIC_COLOR_INVERTED_DEFINITIONS["blue-inverted"],
    "secondary": "#98989d",
    "tertiary": "#3a3a3c",
}

export const LIGHT_MODE_COLORS: Record<ColorNames, string> = maps.parse([
    ...Object.entries(LIGHT_FUNCTIONAL_COLORS) as [FunctionalColors, string][],
    ...Object.entries(LIGHT_THEME_COLORS) as [ThemeColors, string][],
    ...Object.entries(BASIC_COLOR_DEFINITIONS) as [BasicColors, string][],
])

export const DARK_MODE_COLORS: Record<ColorNames, string> = maps.parse([
    ...Object.entries(DARK_FUNCTIONAL_COLORS) as [FunctionalColors, string][],
    ...Object.entries(DARK_THEME_COLORS) as [ThemeColors, string][],
    ...Object.entries(BASIC_COLOR_DEFINITIONS).map(([c]) => [c, BASIC_COLOR_INVERTED_DEFINITIONS[`${c as BasicColors}-inverted`]] as [BasicColors, string]),
])

const CSS_VAR_NAMES: Record<ColorNames, string> = {
    "background": "--color-bg",
    "block": "--color-block",
    "sidebar": "--color-sidebar",
    "grouped": "--color-grouped",
    "border": "--color-border",
    "separator": "--color-separator",
    "text": "--color-text",
    "text-inverted": "--color-text-inverted",
    "secondary-text": "--color-text-secondary",
    "fill-hover": "--color-fill-hover",
    "fill-active": "--color-fill-active",
    "overlay": "--color-overlay",
    "primary": "--color-primary",
    "info": "--color-info",
    "success": "--color-success",
    "warning": "--color-warning",
    "danger": "--color-danger",
    "link": "--color-link",
    "secondary": "--color-secondary",
    "tertiary": "--color-tertiary",
    "green": "--color-green",
    "blue": "--color-blue",
    "skyblue": "--color-skyblue",
    "teal": "--color-teal",
    "cyan": "--color-cyan",
    "yellow": "--color-yellow",
    "red": "--color-red",
    "orange": "--color-orange",
    "pink": "--color-pink",
    "deeppink": "--color-deeppink",
    "tea": "--color-tea",
    "brown": "--color-brown",
}

/** 运行时颜色。样式里用这个，深浅色由 CSS 变量切换。 */
export const CSS_COLORS: Record<ColorNames, string> = maps.parse(
    (Object.entries(CSS_VAR_NAMES) as [ColorNames, string][]).map(([name, cssVar]) => [name, `var(${cssVar})`])
)

function emitTheme(colors: Record<ColorNames, string>, extras: {shadow: string, shadowSoft: string, focusRing: string}): string {
    return `
    --color-bg: ${colors.background};
    --color-block: ${colors.block};
    --color-sidebar: ${colors.sidebar};
    --color-grouped: ${colors.grouped};
    --color-text: ${colors.text};
    --color-text-inverted: ${colors["text-inverted"]};
    --color-text-secondary: ${colors["secondary-text"]};
    --color-border: ${colors.border};
    --color-separator: ${colors.separator};
    --color-fill-hover: ${colors["fill-hover"]};
    --color-fill-active: ${colors["fill-active"]};
    --color-overlay: ${colors.overlay};
    --shadow-overlay: ${extras.shadow};
    --shadow-soft: ${extras.shadowSoft};
    --focus-ring: ${extras.focusRing};
    ${BASIC_COLOR_NAMES.map(name => `--color-${name}: ${colors[name]};`).join("\n    ")}
    ${THEME_COLOR_NAMES.map(name => `--color-${name}: ${colors[name]};`).join("\n    ")}
    `
}

/** 注入到 :root 与 Shadow DOM 的 #body，保证扩展页和宿主页注入 UI 都能取到令牌。 */
export const THEME_TOKEN_CSS = `
:root, #body {
    --hairline: 1px;
    --radius-small: 6px;
    --radius-std: 8px;
    --radius-large: 10px;
    --radius-card: 12px;
    --radius-round: 999px;
    --duration-fast: 120ms;
    --duration-std: 180ms;
    --ease-std: ease;
    ${emitTheme(LIGHT_MODE_COLORS, {
        shadow: "0 10px 30px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.06)",
        shadowSoft: "0 1px 2px rgba(0, 0, 0, 0.04), 0 4px 12px rgba(0, 0, 0, 0.06)",
        focusRing: "0 0 0 3px rgba(0, 113, 227, 0.32)",
    })}
}

@media (prefers-color-scheme: dark) {
    :root, #body {
        ${emitTheme(DARK_MODE_COLORS, {
            shadow: "0 12px 36px rgba(0, 0, 0, 0.45), 0 1px 2px rgba(0, 0, 0, 0.3)",
            shadowSoft: "0 1px 2px rgba(0, 0, 0, 0.24), 0 6px 16px rgba(0, 0, 0, 0.28)",
            focusRing: "0 0 0 3px rgba(10, 132, 255, 0.4)",
        })}
    }
}

@media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 2dppx) {
    :root, #body {
        --hairline: 0.5px;
    }
}
`
