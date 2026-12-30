export const FONT_SIZE_NAMES = ["tiny", "small", "std", "large", "h4", "h3", "h2", "h1"] as const

export const RADIUS_SIZE_NAMES = ["small", "std", "large", "very-large", "round"] as const

export const ELEMENT_HEIGHT_NAMES = ["tiny", "small", "std", "large", "very-large"] as const

export type FontSizes = typeof FONT_SIZE_NAMES[number]

export type RadiusSizes = typeof RADIUS_SIZE_NAMES[number]

export type ElementHeights = typeof ELEMENT_HEIGHT_NAMES[number]

//字体尺寸选取表，与前端 1.0 一致
export const FONT_SIZES: Record<FontSizes, `${number}px`> = {
    "tiny": "10px",
    "small": "12px",
    "std": "13px",
    "large": "15px",
    "h4": "17px",
    "h3": "20px",
    "h2": "24px",
    "h1": "28px"
}

//圆角尺寸选取表
export const RADIUS_SIZES: Record<RadiusSizes, `${number}px`> = {
    "small": "6px",
    "std": "8px",
    "large": "10px",
    "very-large": "12px",
    "round": "999px"
}

//元素标准高度选取表
export const ELEMENT_HEIGHTS: Record<ElementHeights, `${number}px`> = {
    "tiny": "22px",
    "small": "28px",
    "std": "32px",
    "large": "38px",
    "very-large": "46px"
}

//间隙大小选取表，4px 网格
export const SPACINGS: Record<number, `${number}px`> = {
    "-1": "-4px",
    0: "0px",
    0.5: "2px",
    1: "4px",
    2: "8px",
    3: "12px",
    4: "16px",
    5: "20px",
    6: "24px",
    7: "28px",
    8: "32px",
    9: "36px",
    10: "40px",
    11: "44px",
    12: "48px"
}

export const FONT_FAMILY_STD = `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Segoe UI", "Noto Sans SC", "Noto Sans", sans-serif`

export const FONT_FAMILY_MONOSPACE = `ui-monospace, "SF Mono", Menlo, Monaco, monospace`

export const DURATION_FAST = "120ms"

export const DURATION_STD = "180ms"
