import { BrowserWindow, dialog, ipcMain, IpcMainEvent, IpcMainInvokeEvent, Menu, MessageBoxOptions, OpenDialogOptions, shell } from "electron"
import open, { apps } from "open"
import { ThemeManager } from "@/application/theme"
import { WindowManager } from "@/application/window"
import { MenuManager, UpdateStateOptions } from "@/application/menu"
import { AppDataDriver } from "@/components/appdata"
import { Channel } from "@/components/channel"
import { ServerManager } from "@/components/server"
import { StateManager } from "@/components/state"
import { LocalManager } from "@/components/local"
import { Emitter } from "@/utils/emitter"
import { createIpcClientImpl, createMenuImpl, IpcRemoteOptions } from "./impl"


/**
 * 异步的、有返回的请求。
 */
function ipcHandle<T, R>(channel: string, invoke: (f: T, e: IpcMainInvokeEvent) => Promise<R>) {
    ipcMain.handle(channel, (event, args) => {
        if(!isTrustedSender(event.sender)) {
            throw new Error("Untrusted IPC sender.")
        }
        return invoke(args, event)
    })
}

/**
 * 同步的、有返回的请求。
 */
function ipcHandleSync<T, R>(channel: string, invoke: (f: T, e: IpcMainEvent) => R) {
    ipcMain.on(channel, (event, args) => {
        if(!isTrustedSender(event.sender)) {
            event.returnValue = undefined
            return
        }
        event.returnValue = invoke(args, event)
    })
}

function isTrustedSender(sender: Electron.WebContents): boolean {
    return BrowserWindow.fromWebContents(sender) !== null
}

/**
 * 从客户端主动发送的ipc通信。发送到所有正在运行的窗口。
 */
function ipcEvent<T>(channel: string, emitter: Emitter<T>) {
    emitter.addEventListener(e => {
        for (const window of BrowserWindow.getAllWindows()) {
            window.webContents.send(channel, e)
        }
    })
}

/**
 * 从客户端主动发送的ipc通信。发送到当前聚焦的窗口。
 */
function ipcEventFocus<T>(channel: string, emitter: Emitter<T>) {
    emitter.addEventListener(e => {
        const window = BrowserWindow.getFocusedWindow()
        if(window !== null) window.webContents.send(channel, e)
    })
}

/**
 * 从客户端主动发送的ipc通信。发送到指定的窗口。
 */
function ipcEventWindow<T>(channel: string, emitter: Emitter<T & {window: BrowserWindow}>) {
    emitter.addEventListener(e => {
        const { window, ...context } = e
        window.webContents.send(channel, context)
    })
}

/**
 * 注册全局的IPC远程事件实现。
 */
export function registerGlobalIpcRemoteEvents(appdata: AppDataDriver, channel: Channel, server: ServerManager, state: StateManager, local: LocalManager, theme: ThemeManager, menu: MenuManager, window: WindowManager, options: IpcRemoteOptions) {
    const impl = createIpcClientImpl(appdata, channel, server, state, local, theme, window, options)
    const menuImpl = createMenuImpl()

    ipcHandleSync("/app/env", impl.app.env)
    ipcHandleSync("/app/initialize", impl.app.initialize)
    ipcHandle("/app/login", impl.app.login)
    ipcHandleSync("/app/server-force-stop", impl.app.serverForceStop)
    ipcEvent("/app/env/on-changed", impl.app.envChangedEvent)
    ipcEvent("/app/initialize/on-updated", impl.app.initializeUpdatedEvent)
    ipcEvent("/app/ws-toast", impl.app.wsToastEvent)
    ipcHandle("/local/import-file", impl.local.importFile)
    ipcHandle("/local/load-file", impl.local.loadFile)
    ipcHandle("/local/check-and-load-file", impl.local.checkAndLoadFile)
    ipcHandle("/local/download-export-file", impl.local.downloadExportFile)
    ipcHandle("/local/make-drag-file", impl.local.makeDragFile)
    ipcHandle("/local/cache/status", impl.local.cacheStatus)
    ipcHandle("/local/cache/clean", impl.local.cleanAllCacheFiles)
    ipcHandle("/local/file-watcher/status", impl.local.fileWatcherStatus)
    ipcEvent("/local/file-watcher/changed", impl.local.fileWatcherChangedEvent)
    ipcHandleSync("/window/new-window", impl.window.newWindow)
    ipcHandleSync("/window/close", (_, e) => {
        BrowserWindow.fromWebContents(e.sender)?.close()
    })
    ipcHandleSync("/window/open-setting", impl.window.openSetting)
    ipcHandleSync("/window/open-guide", impl.window.openGuide)
    ipcHandleSync("/window/open-note", impl.window.openNote)
    ipcHandle("/setting/appearance", impl.setting.appearance.get)
    ipcHandle("/setting/appearance/set", impl.setting.appearance.set)
    ipcHandle("/setting/behaviour", impl.setting.behaviour.get)
    ipcHandle("/setting/behaviour/set", impl.setting.behaviour.set)
    ipcHandle("/setting/auth", impl.setting.auth.get)
    ipcHandle("/setting/auth/set", impl.setting.auth.set)
    ipcHandle("/setting/storage", impl.setting.storage.get)
    ipcHandle("/setting/storage/set", impl.setting.storage.set)
    ipcHandle("/setting/channel/list", impl.setting.channel.list)
    ipcHandle("/setting/channel/default", impl.setting.channel.getDefault)
    ipcHandle("/setting/channel/default/set", impl.setting.channel.setDefault)
    ipcHandleSync("/setting/channel/current", impl.setting.channel.getCurrent)
    ipcHandleSync("/setting/channel/toggle", impl.setting.channel.toggle)

    ipcEventFocus("/remote/tabs/control", menu.tabs.controlEvent)
    ipcHandleSync("/remote/tabs/update-state", (value: UpdateStateOptions, e) => menu.tabs.updateState(BrowserWindow.fromWebContents(e.sender)!.id, value))
    ipcHandleSync("/remote/fullscreen", (_, e) => BrowserWindow.fromWebContents(e.sender)!.isFullScreen())
    ipcHandleSync("/remote/fullscreen/set", (value: boolean, e) => { BrowserWindow.fromWebContents(e.sender)!.setFullScreen(value) })
    ipcHandle("/remote/dialog/open-dialog", (value: OpenDialogOptions, e) => dialog.showOpenDialog(BrowserWindow.fromWebContents(e.sender)!, value))
    ipcHandle("/remote/dialog/show-message", (value: MessageBoxOptions, e) => dialog.showMessageBox(BrowserWindow.fromWebContents(e.sender)!, value))
    ipcHandleSync("/remote/dialog/show-error", ({ title, message }: {title: string, message: string}) => { dialog.showErrorBox(title, message) })
    ipcHandle("/remote/menu/popup", menuImpl.popup)
    ipcEventWindow("/remote/menu/popup/response", menuImpl.emitter)
    ipcHandleSync("/remote/shell/open-external", (url: string) => {
        const externalBrowser = appdata.getAppData().behaviourOption.externalBrowser
        let name: string | readonly string[] | undefined = undefined
        if(externalBrowser !== null) {
            if(externalBrowser === "edge" || externalBrowser === "chrome" || externalBrowser === "brave" || externalBrowser === "firefox") {
                name = apps[externalBrowser]
            }else if(externalBrowser === "safari") {
                name = "safari"
            }else{
                const found = appdata.getAppData().behaviourOption.customBrowserList.find(i => i.name === externalBrowser)
                if(found) name = found.path
            }
        }
        open(url, name ? {app: {name}} : undefined).catch(reason => dialog.showErrorBox("打开链接时发生错误", reason))
    })
    ipcHandleSync("/remote/shell/open-path", (url: string) => { shell.openPath(url).catch(reason => dialog.showErrorBox("打开链接时发生错误", reason)) })
    ipcHandleSync("/remote/shell/open-path-in-folder", (url: string) => { shell.showItemInFolder(url) })
    ipcHandleSync("/remote/shell/start-drag-file", ({ thumbnail, filepath }: {thumbnail: string, filepath: string | string[]}, e) => {
        if(typeof filepath === "string") {
            e.sender.startDrag({file: filepath, icon: thumbnail})
        }else{
            e.sender.startDrag({file: "", files: filepath, icon: thumbnail})
        }
    })
}

/**
 * 为单独的窗口注册IPC远程事件。
 */
export function registerWindowIpcRemoteEvent(win: BrowserWindow) {
    win.on("enter-full-screen", () => win.webContents.send("/remote/fullscreen/on-changed", true))
    win.on("leave-full-screen", () => win.webContents.send("/remote/fullscreen/on-changed", false))
}
