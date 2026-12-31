import * as path from "path"
import { BrowserWindow, BrowserWindowConstructorOptions } from "electron"
import { Platform } from "@/utils/process"
import { StateManager } from "@/components/state"
import { StorageManager } from "@/components/storage"
import { APP_FILE, RESOURCE_FILE } from "@/constants/file"
import { createEmitter, Emitter } from "@/utils/emitter"
import { registerWindowIpcRemoteEvent } from "./ipc"
import { ThemeManager } from "./theme"

/**
 * electron的窗口管理器。管控窗口的建立。
 * 窗口管理器会区分不同业务的窗口。
 */
export interface WindowManager {
    /**
     * 初始化加载。并没有什么业务要加载，主要是告知window manager程序已经可用。
     */
    load(): void
    /**
     * 创建一个承载一般业务的普通窗口。
     */
    createWindow(url?: string): BrowserWindow | null
    /**
     * 打开note窗口。
     */
    openNoteWindow(): BrowserWindow | null
    /**
     * 在主窗口中打开便签标签页。
     */
    openNoteTab(): BrowserWindow | null
    /**
     * 打开guide窗口。
     */
    openGuideWindow(): BrowserWindow | null
    /**
     * 打开设置窗口。
     */
    openSettingWindow(): BrowserWindow | null
    /**
     * 获得全部窗口列表。
     */
    getAllWindows(): BrowserWindow[]
    /**
     * 窗口变化的某些事件。
     */
    windowEvent: Emitter<WindowEvent>
}

export interface WindowManagerOptions {
    platform: Platform
    debug?: {
        frontendFromURL?: string
        frontendFromFolder?: string
    }
}

export interface WindowEvent {
    type: "FOCUS" | "CLOSED"
    windowId: number
}

export function createWindowManager(state: StateManager, theme: ThemeManager, storage: StorageManager, options: WindowManagerOptions): WindowManager {
    let ready = false
    let noteWindow: BrowserWindow | null = null

    const icon = createNativeIcon(options.platform, !!options.debug)
    const boundManager = createWindowBoundManager(storage)
    const windowEvent = createEmitter<WindowEvent>()

    function newBrowserWindow(hashURL: string, configure: BrowserWindowConstructorOptions = {}): BrowserWindow {
        const pathname = boundManager.getPathname(hashURL)

        const { width, height, ...config } = configure
        const defaultBound = width && height ? {width, height} : undefined
        const windowBound = boundManager.getWindowConfiguration(pathname, defaultBound)

        const win = new BrowserWindow({
            icon,
            title: "Hedge",
            minHeight: 480,
            minWidth: 640,
            webPreferences: {
                sandbox: false,
                devTools: true,
                preload: path.join(__dirname, 'preload.js'),
            },
            autoHideMenuBar: true,
            titleBarStyle: options.platform === "darwin" ? "hiddenInset" : "hidden",
            titleBarOverlay: options.platform !== "darwin" ? {
                height: 44,
                color: theme.getRuntimeTheme() === "dark" ? "#1C1C1E" : "#FFFFFF",
                symbolColor: theme.getRuntimeTheme() === "dark" ? "#F5F5F7" : "#1D1D1F",
            } : undefined,
            trafficLightPosition: options.platform === "darwin" ? {x: 12, y: 14} : undefined,
            backgroundColor: theme.getRuntimeTheme() === "dark" ? "#1C1C1E" : "#FFFFFF",
            ...windowBound,
            ...config
        })

        if(options.debug) {
            win.on("ready-to-show", () => {
                win.webContents.openDevTools()
            })
        }

        win.on("focus", () => windowEvent.emit({type: "FOCUS", windowId: win.id}))
        win.on("closed", () => windowEvent.emit({type: "CLOSED", windowId: win.id}))

        win.webContents.setWindowOpenHandler(() => ({action: "deny"}))
        win.webContents.on("will-navigate", (event, url) => {
            if(!isAllowedNavigation(url, options.debug?.frontendFromURL)) {
                event.preventDefault()
            }
        })

        boundManager.register(win, pathname)

        registerWindowIpcRemoteEvent(win)

        if(options.debug?.frontendFromURL) {
            win.loadURL(options.debug.frontendFromURL + (hashURL ? `#${hashURL}` : '')).finally(() => {})
        }else if(options.debug?.frontendFromFolder) {
            win.loadFile(path.join(options.debug.frontendFromFolder, RESOURCE_FILE.FRONTEND.INDEX), {hash: hashURL}).finally(() => {})
        }else{
            win.loadFile(path.join(APP_FILE.FRONTEND_FOLDER, RESOURCE_FILE.FRONTEND.INDEX), {hash: hashURL}).finally(() => {})
        }
        return win
    }

    function load() {
        boundManager.load().then(() => {
            //在load之前，禁止通过任何方式打开窗口，防止在loaded之前的意外的前端加载。
            ready = true
            //load时，打开第一个默认窗口
            createWindow()
        })
    }

    function createWindow(url?: string): BrowserWindow | null {
        if(!ready || state.state() !== "READY") {
            //在未登录时，只允许开启一个主要窗口。开启第二窗口只会去唤醒已有窗口。
            for (const window of BrowserWindow.getAllWindows()) {
                if(window != noteWindow) {
                    window.show()
                    return window
                }
            }
        }
        return newBrowserWindow(url || "")
    }

    function findMainWindow(): BrowserWindow | undefined {
        return BrowserWindow.getAllWindows().find(win => {
            if(win === noteWindow) return false
            const hash = new URL(win.webContents.getURL()).hash
            return hash === "" || hash === "#" || hash.startsWith("#/") && !hash.startsWith("#/note") && !hash.startsWith("#/preview") && !hash.startsWith("#/login") && !hash.startsWith("#/init")
        })
    }

    function openMainTab(routeName: string): BrowserWindow | null {
        if(!ready) return null
        const existWin = findMainWindow()
        if(existWin !== undefined) {
            if(existWin.isMinimized()) existWin.restore()
            existWin.show()
            existWin.focus()
            existWin.webContents.send("/remote/tabs/control", {type: "NEW_TAB", routeName})
            return existWin
        }
        return createWindow(`/main?routeName=${routeName}`)
    }

    function openSettingWindow(): BrowserWindow | null {
        if(!ready || state.state() !== "READY") {
            return null
        }
        return openMainTab("Setting")
    }

    function openGuideWindow(): BrowserWindow | null {
        if(!ready) {
            return null
        }
        return openMainTab("Guide")
    }

    function openNoteTab(): BrowserWindow | null {
        if(!ready || state.state() !== "READY") {
            return null
        }
        return openMainTab("Note")
    }

    function openNoteWindow(): BrowserWindow | null {
        if(!ready) {
            return null
        }
        if(noteWindow == null) {
            noteWindow = newBrowserWindow('/note', {width: 480, height: 640, minWidth: 240, minHeight: 320, fullscreenable: false, maximizable: false})
            noteWindow.on("closed", () => {
                noteWindow = null
            })
        }else{
            noteWindow.show()
        }
        return noteWindow
    }

    return {
        load,
        createWindow,
        openNoteWindow,
        openNoteTab,
        openGuideWindow,
        openSettingWindow,
        getAllWindows: BrowserWindow.getAllWindows,
        windowEvent
    }
}

function createWindowBoundManager(storage: StorageManager) {
    let bounds: {[pathname: string]: WindowBound | undefined} = {}

    async function load() {
        const s = storage.isEnabled() ? await storage.get<{[pathname: string]: WindowBound}>("window") : undefined
        if(s !== undefined) bounds = s
    }

    function getPathname(hashURL: string) {
        const idx = hashURL.indexOf("?")
        const p = idx >= 0 ? hashURL.substring(0, idx) : hashURL
        const p2 = p.startsWith("/") ? p.substring(1) : p
        return p2 === "setting" || p2 === "guide" || p2 === "note" || p2 === "preview" ? p2 : "__default__"
    }

    function getWindowConfiguration(pathname: string, defaultBound?: {width?: number, height?: number}): BrowserWindowConstructorOptions {
        const bound = bounds[pathname]
        if(bound !== undefined) {
            return {x: bound.x, y: bound.y, width: bound.width, height: bound.height}
        }else{
            return {width: defaultBound?.width ?? 1280, height: defaultBound?.height ?? 720}
        }
    }

    function register(win: BrowserWindow, pathname: string) {
        const bound = bounds[pathname]
        if(bound !== undefined) {
            if(bound.maximized) win.maximize()
        }

        win.on("close", () => {
            if(storage.isEnabled()) {
                const current = bounds[pathname]
                const newBound = {maximized: win.isMaximized(), ...win.getNormalBounds()}
                if(current === undefined || newBound.maximized !== current.maximized || newBound.x !== current.x || newBound.y !== current.y || newBound.width !== current.width || newBound.height !== current.height) {
                    bounds[pathname] = newBound
                    storage.set("window", bounds).finally()
                }
            }
        })
    }

    return {load, getPathname, getWindowConfiguration, register}
}

interface WindowBound {
    maximized: boolean
    x: number
    y: number
    width: number
    height: number
}

function isAllowedNavigation(url: string, frontendFromURL?: string): boolean {
    if(url.startsWith("file://")) return true
    if(frontendFromURL && url.startsWith(frontendFromURL)) return true
    return false
}

function createNativeIcon(platform: Platform, debug: boolean) {
    if(platform === "linux") {
        return debug ? path.join(__dirname, "../../build/linux/files/hedge.png") : path.join(__dirname, "../../../hedge.png")
    }else if(platform === "win32") {
        return debug ? path.join(__dirname, "../../build/win32/files/hedge.ico") : path.join(__dirname, "../../../hedge.ico")
    }else{
        return undefined
    }
}
