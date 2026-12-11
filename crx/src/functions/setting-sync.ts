import type { Setting } from "@/functions/setting"
import { objects } from "@/utils/primitives"
import { getEnvironmentType } from "@/utils/document"
import { notify } from "@/services/notification"

/**
 * 只保存在本机、不参与服务端同步的同步控制信息。
 *
 * lastUpdate：本地同步区最近一次被修改的时间。0 表示还没有本地修改。
 * lastSync：上次和服务器达成一致的时间戳。0 表示还没成功同步过。
 * 服务器时间戳 S 由查询接口返回，null 表示服务器还没有数据。
 *
 * - S 为空：把本地数据写到服务器。
 * - S == lastSync 且 lastUpdate == lastSync：已经一致。
 * - lastUpdate > lastSync 且 S == lastSync：只有本地改过，写入服务器。
 * - lastUpdate == lastSync 且 S > lastSync：只有服务器改过，读回本地。从未改过本地时 lastUpdate 和 lastSync 都是 0，也会走这条。
 * - 两边的时间都晚于 lastSync，或 S 早于 lastSync：冲突，等用户选择保留哪一份。
 */
export interface SettingSync {
    enabled: boolean
    lastUpdate: number
    lastSync: number
    conflict: {
        localUpdatedAt: number
        serverUpdatedAt: number
    } | null
    lastError: string | null
}

export interface SyncableSetting {
    version: string
    website: Setting["website"]
    toolkit: Setting["toolkit"]
    extension: Setting["extension"]
}

export type SyncPhase = "disabled" | "disconnected" | "synced" | "conflict" | "error"

export interface SyncReport {
    phase: SyncPhase
    lastUpdate: number
    lastSync: number
    serverUpdatedAt: number | null
    message: string | null
    setting: Setting
}

interface RemoteSync {
    updatedAt: number
    data: unknown
}

type SyncDecision =
    | { type: "idle" }
    | { type: "push", updatedAt: number }
    | { type: "pull" }
    | { type: "conflict", localUpdatedAt: number, serverUpdatedAt: number }

const CONFLICT_NOTIFICATION = "EXTENSION_SETTING_SYNC_CONFLICT"

export function defaultSettingSync(): SettingSync {
    return {
        enabled: false,
        lastUpdate: 0,
        lastSync: 0,
        conflict: null,
        lastError: null
    }
}

export function syncableOf(setting: Setting): SyncableSetting {
    return {
        version: setting.version,
        website: setting.website,
        toolkit: setting.toolkit,
        extension: setting.extension
    }
}

export function syncableChanged(a: Setting, b: Setting): boolean {
    return !objects.deepEquals(syncableOf(a), syncableOf(b))
}

/** 旧数据没有 sync 字段时补上。已有自定义内容的，把 lastUpdate 记成现在，避免第二台浏览器静默覆盖。 */
export function ensureSettingSync(setting: Setting, customized: boolean): { sync: SettingSync, changed: boolean } {
    const current = setting.sync
    if(current && typeof current.enabled === "boolean" && typeof current.lastUpdate === "number" && typeof current.lastSync === "number") {
        const sync: SettingSync = {
            enabled: current.enabled,
            lastUpdate: current.lastUpdate,
            lastSync: current.lastSync,
            conflict: current.conflict ?? null,
            lastError: current.lastError ?? null
        }
        const changed = current.conflict !== sync.conflict || current.lastError !== sync.lastError
        return { sync, changed }
    }
    return {
        sync: {
            ...defaultSettingSync(),
            lastUpdate: customized ? Date.now() : 0
        },
        changed: true
    }
}

export function decideSync(sync: SettingSync, remote: RemoteSync | null, now: number): SyncDecision {
    if(!sync.enabled) return { type: "idle" }
    const updatedAt = sync.lastUpdate
    const syncedAt = sync.lastSync
    const serverUpdatedAt = remote?.updatedAt ?? null
    if(serverUpdatedAt === null) return { type: "push", updatedAt: updatedAt > 0 ? updatedAt : now }
    if(serverUpdatedAt === syncedAt && updatedAt === syncedAt) return { type: "idle" }
    if(updatedAt > syncedAt && serverUpdatedAt === syncedAt) return { type: "push", updatedAt }
    if(updatedAt === syncedAt && serverUpdatedAt > syncedAt) return { type: "pull" }
    if(updatedAt > syncedAt && serverUpdatedAt > syncedAt) {
        return { type: "conflict", localUpdatedAt: updatedAt, serverUpdatedAt }
    }
    if(serverUpdatedAt < syncedAt) {
        return { type: "conflict", localUpdatedAt: Math.max(updatedAt, syncedAt), serverUpdatedAt }
    }
    if(serverUpdatedAt > updatedAt) return { type: "pull" }
    return { type: "idle" }
}

export interface SyncStorage {
    read(): Promise<Setting>
    write(setting: Setting, previous?: Setting): Promise<void>
    migrate(setting: Setting): Promise<Setting>
}

export async function reconcileSetting(storage: SyncStorage): Promise<SyncReport> {
    const current = await storage.read()
    if(!current.sync.enabled) {
        return reportOf(current, "disabled", null, null)
    }
    const wasConflict = current.sync.conflict !== null
    let remote: RemoteSync | null
    try {
        remote = await fetchRemote()
    }catch(err) {
        const message = err instanceof Error ? err.message : "未连接到服务端。"
        const disconnected = message === "未连接到服务端。"
        current.sync.lastError = message
        await storage.write(current)
        return reportOf(current, disconnected ? "disconnected" : "error", null, message)
    }
    const decision = decideSync({ ...current.sync, conflict: null }, remote, Date.now())
    if(decision.type === "push") {
        current.sync.lastUpdate = decision.updatedAt
        const written = await pushRemote(current, decision.updatedAt)
        if(typeof written === "string") {
            current.sync.lastError = written
            await storage.write(current)
            return reportOf(current, written === "未连接到服务端。" ? "disconnected" : "error", remote?.updatedAt ?? null, written)
        }
        current.sync.lastSync = decision.updatedAt
        current.sync.conflict = null
        current.sync.lastError = null
        await storage.write(current)
        return reportOf(current, "synced", decision.updatedAt, null)
    }
    if(decision.type === "pull" && remote) {
        const next = await storage.migrate(applyRemote(current, remote))
        next.general = current.general
        next.sync = {
            ...current.sync,
            lastUpdate: remote.updatedAt,
            lastSync: remote.updatedAt,
            conflict: null,
            lastError: null
        }
        await storage.write(next, current)
        return reportOf(next, "synced", remote.updatedAt, null)
    }
    if(decision.type === "conflict") {
        current.sync.conflict = {
            localUpdatedAt: decision.localUpdatedAt,
            serverUpdatedAt: decision.serverUpdatedAt
        }
        current.sync.lastError = null
        await storage.write(current)
        if(!wasConflict) notifyConflict()
        return reportOf(current, "conflict", decision.serverUpdatedAt, null)
    }
    if(current.sync.conflict !== null || current.sync.lastError !== null) {
        current.sync.conflict = null
        current.sync.lastError = null
        await storage.write(current)
    }
    return reportOf(current, "synced", remote?.updatedAt ?? null, null)
}

export async function resolveSettingConflict(storage: SyncStorage, choice: "local" | "remote"): Promise<SyncReport> {
    const current = await storage.read()
    if(choice === "remote") {
        let remote: RemoteSync | null
        try {
            remote = await fetchRemote()
        }catch(err) {
            const message = err instanceof Error ? err.message : "未连接到服务端。"
            current.sync.lastError = message
            await storage.write(current)
            return reportOf(current, message === "未连接到服务端。" ? "disconnected" : "error", current.sync.conflict?.serverUpdatedAt ?? null, message)
        }
        if(remote === null) {
            current.sync.lastError = "服务器上没有可恢复的设置。"
            await storage.write(current)
            return reportOf(current, "error", null, current.sync.lastError)
        }
        const next = await storage.migrate(applyRemote(current, remote))
        next.general = current.general
        next.sync = {
            ...current.sync,
            enabled: true,
            lastUpdate: remote.updatedAt,
            lastSync: remote.updatedAt,
            conflict: null,
            lastError: null
        }
        await storage.write(next, current)
        return reportOf(next, "synced", remote.updatedAt, null)
    }

    let serverUpdatedAt = current.sync.conflict?.serverUpdatedAt ?? 0
    try {
        const remote = await fetchRemote()
        serverUpdatedAt = remote?.updatedAt ?? serverUpdatedAt
    }catch(err) {
        const message = err instanceof Error ? err.message : "未连接到服务端。"
        current.sync.lastError = message
        await storage.write(current)
        return reportOf(current, message === "未连接到服务端。" ? "disconnected" : "error", serverUpdatedAt || null, message)
    }
    const updatedAt = current.sync.lastUpdate > serverUpdatedAt ? current.sync.lastUpdate : Date.now()
    current.sync.lastUpdate = updatedAt
    const written = await pushRemote(current, updatedAt)
    if(typeof written === "string") {
        current.sync.lastError = written
        await storage.write(current)
        return reportOf(current, written === "未连接到服务端。" ? "disconnected" : "error", serverUpdatedAt || null, written)
    }
    current.sync.lastSync = updatedAt
    current.sync.conflict = null
    current.sync.lastError = null
    await storage.write(current)
    return reportOf(current, "synced", updatedAt, null)
}

function applyRemote(current: Setting, remote: RemoteSync): Setting {
    const data = isSyncable(remote.data) ? remote.data : {}
    return {
        ...current,
        version: typeof data.version === "string" ? data.version : current.version,
        website: data.website ?? current.website,
        toolkit: data.toolkit ?? current.toolkit,
        extension: data.extension ?? current.extension
    }
}

function isSyncable(data: unknown): data is Partial<SyncableSetting> {
    return typeof data === "object" && data !== null
}

async function fetchRemote(): Promise<RemoteSync | null> {
    const { server } = await import("@/functions/server")
    const res = await server.setting.extensionSync.get()
    if(!res.ok) {
        if(res.exception === undefined) throw new Error("未连接到服务端。")
        throw new Error(res.exception.message || "读取同步数据失败。")
    }
    if(res.data.updatedAt === null || res.data.data === null) return null
    return { updatedAt: res.data.updatedAt, data: res.data.data }
}

async function pushRemote(setting: Setting, updatedAt: number): Promise<true | string> {
    const { server } = await import("@/functions/server")
    const res = await server.setting.extensionSync.update({ updatedAt, data: syncableOf(setting) })
    if(!res.ok) {
        if(res.exception === undefined) return "未连接到服务端。"
        return res.exception.message || "写入同步数据失败。"
    }
    return true
}

function notifyConflict() {
    const message = {
        notificationId: CONFLICT_NOTIFICATION,
        title: "扩展设置同步冲突",
        message: "本地和服务器上的扩展设置都有修改。请打开扩展设置页，选择保留哪一份。"
    }
    if(getEnvironmentType() === "CONTENT_SCRIPT") {
        // 不经过 messages 模块，避免 setting → server → setting 的循环依赖。
        chrome.runtime.sendMessage({type: "NOTIFICATION", msg: message})
    }else{
        notify(message)
    }
}

function reportOf(setting: Setting, phase: SyncPhase, serverUpdatedAt: number | null, message: string | null): SyncReport {
    return {
        phase,
        lastUpdate: setting.sync.lastUpdate,
        lastSync: setting.sync.lastSync,
        serverUpdatedAt,
        message,
        setting
    }
}

