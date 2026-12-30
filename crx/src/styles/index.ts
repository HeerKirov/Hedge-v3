import { createGlobalStyle } from "styled-components"
import { CSS_COLORS, THEME_TOKEN_CSS } from "./color"
import { FONT_FAMILY_MONOSPACE, FONT_FAMILY_STD, FONT_SIZES } from "./size"

export { BASIC_COLOR_NAMES, THEME_COLOR_NAMES, LIGHT_MODE_COLORS, DARK_MODE_COLORS, CSS_COLORS } from "./color"
export { FONT_SIZE_NAMES, RADIUS_SIZE_NAMES, ELEMENT_HEIGHT_NAMES, FONT_SIZES, RADIUS_SIZES, ELEMENT_HEIGHTS, SPACINGS, FONT_FAMILY_STD, FONT_FAMILY_MONOSPACE, DURATION_FAST, DURATION_STD } from "./size"
export type { BasicColors, ThemeColors, FunctionalColors, ColorNames } from "./color"
export type { FontSizes, RadiusSizes, ElementHeights } from "./size"

export { MarginCSS } from "./css"

export const GlobalStyle = createGlobalStyle`
${THEME_TOKEN_CSS}

html, body, #root {
    height: 100%;
}

body, #body {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
    text-align: initial;
    padding: initial;
    margin: initial;
    font-family: ${FONT_FAMILY_STD};
    font-size: ${FONT_SIZES["std"]};
    line-height: 1.45;
    color: ${CSS_COLORS["text"]};
}

body {
    background-color: ${CSS_COLORS["background"]};
}

#body {
    background-color: transparent;
}

html::-webkit-scrollbar {
    display: none;
}

*::-webkit-scrollbar {
    width: 8px;
    height: 8px;
}

*::-webkit-scrollbar-thumb {
    background-color: ${CSS_COLORS["border"]};
    border-radius: 999px;
    border: 2px solid transparent;
    background-clip: padding-box;
}

*::-webkit-scrollbar-track {
    background: transparent;
}

::selection {
    background-color: rgba(0, 113, 227, 0.22);
}

@media (prefers-color-scheme: dark) {
    ::selection {
        background-color: rgba(10, 132, 255, 0.36);
    }
}

a {
    text-decoration: none;
    cursor: pointer;
    color: ${CSS_COLORS["link"]};
    transition: color var(--duration-fast) var(--ease-std);
    &:hover {
        color: ${CSS_COLORS["primary"]};
    }
}

button {
    appearance: none;
    -webkit-writing-mode: horizontal-tb !important;
    border-style: none;
    border-image: initial;
    border-color: transparent;
    border-width: 0;
    word-spacing: normal;
    letter-spacing: normal;
    text-rendering: auto;
    text-transform: none;
    text-indent: 0;
    text-shadow: none;
    text-align: center;
    justify-content: center;
    white-space: nowrap;
    align-items: center;
    display: inline-flex;
    box-sizing: border-box;
    color: inherit;
    font-family: inherit;
    background: transparent;
    cursor: pointer;
    &:disabled {
        cursor: default;
    }
}

button:focus-visible,
a:focus-visible,
input:focus-visible,
textarea:focus-visible,
select:focus-visible {
    outline: none;
    box-shadow: var(--focus-ring);
}

input[type="text"],
input[type="number"],
input[type="password"],
textarea,
select {
    -webkit-writing-mode: horizontal-tb !important;
    text-rendering: auto;
    letter-spacing: normal;
    word-spacing: normal;
    text-transform: none;
    text-indent: 0;
    text-shadow: none;
    text-align: start;
    box-sizing: border-box;
    font-family: inherit;
}

html,
body,
p,
ol,
ul,
li,
dl,
dt,
dd,
blockquote,
figure,
fieldset,
legend,
textarea,
pre,
iframe,
hr,
h1,
h2,
h3,
h4,
h5,
h6 {
    margin: 0;
    padding: 0;
}

div {
    box-sizing: border-box;
}

article,
aside,
figure,
footer,
header,
hgroup,
section {
    display: block;
}

span {
    font-style: inherit;
    font-weight: inherit;
}

h1 {
    font-size: ${FONT_SIZES["h1"]};
    font-weight: 650;
    letter-spacing: -0.02em;
}

h2 {
    font-size: ${FONT_SIZES["h2"]};
    font-weight: 650;
    letter-spacing: -0.015em;
}

h3 {
    font-size: ${FONT_SIZES["h3"]};
    font-weight: 600;
}

h4 {
    font-size: ${FONT_SIZES["h4"]};
    font-weight: 600;
}

code {
    font-weight: normal;
    padding-right: 0.25em;
    padding-left: 0.25em;
    color: ${CSS_COLORS["danger"]};
    font-family: ${FONT_FAMILY_MONOSPACE};
}

img,
video {
    display: block;
}
`
