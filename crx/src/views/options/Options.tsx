import { useState } from "react"
import { styled } from "styled-components"
import { Icon } from "@/components/universal"
import { StandardSideLayout } from "@/components/layouts"
import { useSetting } from "@/hooks/setting"
import { objects } from "@/utils/primitives"
import { usePartialSet } from "@/utils/reactivity"
import { CSS_COLORS, FONT_SIZES, SPACINGS } from "@/styles"
import { OptionsGeneralPanel } from "./OptionsGeneral"
import { OptionsWebsitePanel } from "./OptionsWebsite"
import { OptionsToolkitPanel } from "./OptionsToolkit"
import { OptionsExtensionPanel } from "./OptionsExtension"

export function Options() {
    const { setting, saveSetting, replaceSetting } = useSetting()

    const [panel, setPanel] = useState<"general" | "website" | "toolkit" | "extension">("general")

    const setSettingPartial = usePartialSet(setting, saveSetting)

    const left = <>
        <Header>Hedge v3 Helper</Header>
        <SecondaryHeader>工具配置与扩展选项</SecondaryHeader>
        <NavButton $selected={panel === "general"} onClick={() => setPanel("general")}><Icon icon="server"/><span>通用选项</span></NavButton>
        <NavButton $selected={panel === "website"} onClick={() => setPanel("website")}><Icon icon="toolbox"/><span>网站增强</span></NavButton>
        <NavButton $selected={panel === "toolkit"} onClick={() => setPanel("toolkit")}><Icon icon="download"/><span>下载增强</span></NavButton>
        <NavButton $selected={panel === "extension"} onClick={() => setPanel("extension")}><Icon icon="gear"/><span>扩展选项</span></NavButton>
    </>

    const content = panel === "general" ? <OptionsGeneralPanel general={setting?.general} sync={setting?.sync} onUpdateGeneral={v => setSettingPartial("general", v)} onUpdateSync={v => setSettingPartial("sync", v)} onSettingReplaced={next => replaceSetting(setting && objects.deepEquals(setting.general, next.general) ? {...next, general: setting.general} : next)}/>
        : panel === "website" ? <OptionsWebsitePanel website={setting?.website} onUpdateWebsite={v => setSettingPartial("website", v)}/>
        : panel === "toolkit" ? <OptionsToolkitPanel toolkit={setting?.toolkit} onUpdateToolkit={v => setSettingPartial("toolkit", v)}/>
        : panel === "extension" ? <OptionsExtensionPanel extension={setting?.extension} onUpdateExtension={v => setSettingPartial("extension", v)}/>
        :  undefined

    return <StandardSideLayout left={left} content={<ContentWrap>{content}</ContentWrap>} contentPadding={6}/>
}

const Header = styled.h3`
    margin: ${SPACINGS[2]} ${SPACINGS[2]} ${SPACINGS[1]};
    user-select: none;
    font-size: ${FONT_SIZES["large"]};
    font-weight: 650;
`

const SecondaryHeader = styled.div`
    margin: 0 ${SPACINGS[2]} ${SPACINGS[4]};
    user-select: none;
    color: ${CSS_COLORS["secondary-text"]};
    font-size: ${FONT_SIZES["small"]};
`

const NavButton = styled.button<{ $selected: boolean }>`
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: ${SPACINGS[2]};
    width: 100%;
    height: 32px;
    margin-top: ${SPACINGS[1]};
    padding: 0 0.85em;
    border-radius: 8px;
    font-size: ${FONT_SIZES["std"]};
    text-align: left;
    color: ${p => p.$selected ? CSS_COLORS["text"] : CSS_COLORS["text"]};
    background-color: ${p => p.$selected ? CSS_COLORS["fill-active"] : "transparent"};
    transition: background-color var(--duration-fast) var(--ease-std);
    &:hover {
        background-color: ${p => p.$selected ? CSS_COLORS["fill-active"] : CSS_COLORS["fill-hover"]};
    }
    > span {
        flex: 1 1 auto;
        min-width: 0;
    }
`

const ContentWrap = styled.div`
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    padding-bottom: ${SPACINGS[8]};
`
