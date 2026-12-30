import { useEffect, useRef, useState } from "react"
import { styled } from "styled-components"
import { Button, FormattedText, Group, Icon, Header, LayouttedDiv, SecondaryText, Separator } from "@/components/universal"
import { CheckBox, Input } from "@/components/form"
import { Setting, settings, SyncReport } from "@/functions/setting"
import { notify } from "@/services/notification"
import { useServerHealth } from "@/hooks/server"
import { useEditor } from "@/utils/reactivity"
import { documents } from "@/utils/document"
import { CSS_COLORS, FONT_SIZES, RADIUS_SIZES, SPACINGS } from "@/styles"

interface OptionsGeneralPanelProps {
    general: Setting["general"] | null | undefined
    sync: Setting["sync"] | null | undefined
    onUpdateGeneral?(general: Setting["general"]): void
    onUpdateSync?(sync: Setting["sync"]): void
    onSettingReplaced?(setting: Setting): void
}

export function OptionsGeneralPanel(props: OptionsGeneralPanelProps) {
    return <>
        <ServerPanel general={props.general} onUpdateGeneral={props.onUpdateGeneral}/>
        <Separator spacing={[4, 1]}/>
        <SyncPanel sync={props.sync} onUpdateSync={props.onUpdateSync} onSettingReplaced={props.onSettingReplaced}/>
        <Separator spacing={[2, 1]}/>
        <ConfigPanel/>
    </>
}

function SyncPanel(props: {sync: Setting["sync"] | null | undefined, onUpdateSync?(sync: Setting["sync"]): void, onSettingReplaced?(setting: Setting): void}) {
    const { health } = useServerHealth()
    const [report, setReport] = useState<SyncReport | null>(null)
    const [working, setWorking] = useState(false)
    const replacedRef = useRef(props.onSettingReplaced)
    replacedRef.current = props.onSettingReplaced

    const applyReport = (next: SyncReport) => {
        setReport(next)
        replacedRef.current?.(next.setting)
    }

    const runReconcile = async () => {
        setWorking(true)
        try {
            applyReport(await settings.reconcile())
        }finally {
            setWorking(false)
        }
    }

    useEffect(() => {
        if(!props.sync?.enabled || health !== "READY") return
        let cancel = false
        setWorking(true)
        settings.reconcile().then(next => {
            if(cancel) return
            setReport(next)
            replacedRef.current?.(next.setting)
        }).finally(() => {
            if(!cancel) setWorking(false)
        })
        return () => { cancel = true }
    }, [props.sync?.enabled, health])

    if(!props.sync) return null

    const phase: SyncReport["phase"] = !props.sync.enabled ? "disabled"
        : (report?.phase === "conflict" || (props.sync.conflict !== null && report?.phase !== "synced")) ? "conflict"
        : report?.phase === "error" ? "error"
        : health !== "READY" ? "disconnected"
        : (report?.phase ?? "synced")
    const pending = props.sync.enabled && (working || health === "UNKNOWN" || health === "LOADING" || health === "INITIALIZING")
    const lastSync = report?.lastSync ?? props.sync.lastSync
    const lastUpdate = report?.lastUpdate ?? props.sync.lastUpdate
    const serverUpdatedAt = report?.serverUpdatedAt ?? props.sync.conflict?.serverUpdatedAt ?? null
    const localUpdatedAt = props.sync.conflict?.localUpdatedAt ?? lastUpdate

    const resolve = async (choice: "local" | "remote") => {
        setWorking(true)
        try {
            applyReport(await settings.resolveSync(choice))
        }finally {
            setWorking(false)
        }
    }

    return <>
        <Header>扩展设置同步</Header>
        <p>把配置同步到当前连接的服务端。</p>
        <LayouttedDiv mt={2}>
            <CheckBox checked={props.sync.enabled} disabled={working} onUpdateChecked={v => props.onUpdateSync?.({...props.sync!, enabled: v})}>通过服务端同步扩展选项存储</CheckBox>
        </LayouttedDiv>
        <LayouttedDiv mt={2} backgroundColor="grouped" radius="very-large" display="inline-block" padding={[2, 3]} >
            <FormattedText color="secondary">同步状态：</FormattedText>
            {pending ? "正在同步" : PHASE_TEXT[phase]}
            {!pending && (phase === "error" || phase === "conflict") && (report?.message || props.sync.lastError) ? `（${report?.message || props.sync.lastError}）` : ""}
            <SecondaryText>最近同步：{formatTime(lastSync)}　　本地修改：{formatTime(lastUpdate)}{serverUpdatedAt ? `　　服务器：${formatTime(serverUpdatedAt)}` : ""}</SecondaryText>
        </LayouttedDiv>
        {phase === "conflict" && <LayouttedDiv mt={2}>
            <p>本地在 {formatTime(localUpdatedAt)} 修改，服务器在 {formatTime(serverUpdatedAt)} 修改。请选择要保留的一份。</p>
            {health !== "READY" && <p>当前没有连上服务端，连上之后才能选择保留哪一份。</p>}
            <Group>
                <Button type="primary" disabled={working || health !== "READY"} onClick={() => resolve("local")}>保留本地</Button>
                <Button type="primary" disabled={working || health !== "READY"} onClick={() => resolve("remote")}>保留服务器</Button>
            </Group>
        </LayouttedDiv>}
        {props.sync.enabled && phase !== "conflict" && <LayouttedDiv mt={2}>
            <Button disabled={working || health !== "READY"} onClick={runReconcile}><Icon icon="sync" mr={2}/>立即同步</Button>
        </LayouttedDiv>}
    </>
}

const PHASE_TEXT: Record<SyncReport["phase"], string> = {
    disabled: "未开启",
    disconnected: "未连接到服务端",
    synced: "已同步",
    conflict: "同步冲突",
    error: "同步失败"
}

function formatTime(ts: number | null | undefined): string {
    if(!ts) return "—"
    return new Date(ts).toLocaleString()
}

function formatDelta(a: number, b: number): string {
    const minutes = Math.round(Math.abs(a - b) / 60000)
    if(minutes < 1) return "不到 1 分钟"
    if(minutes < 60) return `${minutes} 分钟`
    const hours = Math.round(minutes / 60)
    if(hours < 48) return `${hours} 小时`
    return `${Math.round(hours / 24)} 天`
}

function ServerPanel(props: Pick<OptionsGeneralPanelProps, "general" | "onUpdateGeneral">) {
    const { health, refreshHealth } = useServerHealth()

    const { editor, changed, setProperty, save } = useEditor({
        value: props.general,
        updateValue: props.onUpdateGeneral,
        default: () => ({
            host: "",
            token: ""
        }),
        afterChange() {
            refreshHealth()
        }
    })

    return <>
        <Header>核心服务</Header>
        <p>扩展可连接到Hedge App的服务端，以提供来源数据收集、相似项查找等一系列功能。</p>
        <StatusCard>
            <div>
                <FormattedText color="secondary">服务端状态 </FormattedText>
                <StyledHealth $status={health}>{health}</StyledHealth>
                <LayouttedDiv color="secondary" size="small" mt={1}>{STATUS_TO_DESCRIPTION[health]}</LayouttedDiv>
            </div>
            <Button size="small" onClick={() => refreshHealth()}>刷新</Button>
        </StatusCard>
        <StyledTable>
            <tbody>
            <tr>
                <th>连接Host</th>
                <th>连接Token</th>
                <th></th>
            </tr>
            <tr>
                <td><Input width="100%" placeholder="连接Host" value={editor.host} onUpdateValue={v => setProperty("host", v)}/></td>
                <td><Input width="100%" type="password" placeholder="连接Token" value={editor.token} onUpdateValue={v => setProperty("token", v)}/></td>
                <td>{changed && <Button mode="filled" type="primary" onClick={save}><Icon icon="save" mr={2}/>保存</Button>}</td>
            </tr>
            </tbody>
        </StyledTable>
        <SecondaryText>连接到核心服务的地址。为了确保稳定连接，建议在「核心服务」设置中设定固定的端口号。</SecondaryText>
    </>
}

function ConfigPanel() {

    const exportConfig = async () => {
        const setting = await settings.get()
        documents.clickDownload("config.json", setting)
    }

    const importConfig = async () => {
        // 创建一个隐藏的文件输入框
        const fileInput = document.createElement("input")
        fileInput.type = "file"
        fileInput.accept = ".json"

        // 当用户选择文件时处理文件
        fileInput.onchange = (event) => {
            const file = (event.target as HTMLInputElement).files?.[0]
            if(file) {
                const reader = new FileReader()
                reader.onload = async e => {
                    try {
                        const config = JSON.parse((e.target as FileReader).result as string)
                        console.log("import config: ", config)
                        await settings.importAndMigrate(config)
                        notify({
                            title: "导入配置成功",
                            message: `已成功应用配置文件${file.name}。`
                        })
                        window.location.reload()
                    }catch (err) {
                        notify({
                            title: "导入配置失败",
                            message: err instanceof Error ? err.message : typeof err === "string" ? err : "未知错误，请查看控制台。"
                        })
                        console.error(err)
                    }
                }
                reader.readAsText(file)
            }
        }

        fileInput.click()
    }

    return <>
        <Header>导入/导出配置</Header>
        <p>将配置内容导入/导出以进行备份或迁移。</p>
        <LayouttedDiv mt={2}>
            <Button type="primary" onClick={exportConfig}><Icon icon="file-export" mr={2}/>导出配置</Button>
            <Button type="primary" onClick={importConfig}><Icon icon="file-import" mr={2}/>导入配置</Button>
        </LayouttedDiv>
    </>
}

const StatusCard = styled.div`
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: ${SPACINGS[3]};
    margin-top: ${SPACINGS[1]};
    padding: ${SPACINGS[3]} ${SPACINGS[4]};
    background-color: ${CSS_COLORS["grouped"]};
    border-radius: ${RADIUS_SIZES["very-large"]};
`

const StyledHealth = styled.span<{ $status: "NOT_INITIALIZED" | "INITIALIZING" | "LOADING" | "READY" | "DISCONNECTED" | "UNKNOWN" }>`
    font-size: ${FONT_SIZES["large"]};
    margin-right: ${SPACINGS[4]};
    color: ${p => CSS_COLORS[STATUS_TO_COLOR[p.$status]]};
`

const StyledTable = styled.table`
    text-align: left;
    margin-top: ${SPACINGS[3]};
    width: 100%;
    background-color: ${CSS_COLORS["grouped"]};
    border-radius: ${RADIUS_SIZES["very-large"]};
    border-collapse: separate;
    border-spacing: 0;
    overflow: hidden;
    th, td {
        padding: ${SPACINGS[3]} ${SPACINGS[4]};
        vertical-align: middle;
    }
    td:nth-child(1), td:nth-child(2),
    th:nth-child(1), th:nth-child(2) {
        width: 42%;
    }
    th {
        font-size: ${FONT_SIZES["small"]};
        font-weight: 600;
        color: ${CSS_COLORS["secondary-text"]};
        letter-spacing: 0.04em;
    }
    tr + tr td {
        box-shadow: inset 0 var(--hairline) 0 ${CSS_COLORS["separator"]};
    }
`

const STATUS_TO_COLOR = {
    "NOT_INITIALIZED": "warning",
    "INITIALIZING": "warning",
    "LOADING": "primary",
    "READY": "success",
    "DISCONNECTED": "danger",
    "UNKNOWN": "warning",
} as const

const STATUS_TO_DESCRIPTION = {
    "NOT_INITIALIZED": "核心服务还没有初始化。",
    "INITIALIZING": "核心服务正在初始化……",
    "LOADING": "核心服务正在启动……",
    "READY": "核心服务已连接。",
    "DISCONNECTED": "核心服务未连接。请检查核心服务是否开启，以及Host、Token是否正确配置。",
    "UNKNOWN": "核心服务状态未知。",
}