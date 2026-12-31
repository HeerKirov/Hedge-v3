import { BrowserWindow, IpcMainInvokeEvent, Menu, systemPreferences } from "electron"
import { ThemeManager } from "@/application/theme"
import { WindowManager } from "@/application/window"
import { AppDataDriver, AppDataStatus } from "@/components/appdata"
import { Channel } from "@/components/channel"
import { ServerManager } from "@/components/server"
import { StateManager } from "@/components/state"
import { LocalManager } from "@/components/local"
import { Platform, sleep } from "@/utils/process"
import { createEmitter, createProxyEmitter } from "@/utils/emitter"
import { AppEnvironmentChangedEvent, IpcClient, MenuTemplate, MenuTemplateInIpc } from "./constants"

export interface IpcRemoteOptions {
    platform: Platform
    userDataPath: string
    debugMode: boolean
}

type IpcClientWithoutRemote = Exclude<IpcClient, "remote">

export function createIpcClientImpl(appdata: AppDataDriver, channel: Channel, server: ServerManager, state: StateManager, local: LocalManager, theme: ThemeManager, window: WindowManager, options: IpcRemoteOptions): IpcClientWithoutRemote {
    return {
        app: {
            env() {
                return {
                    platform: options.platform,
                    debugMode: options.debugMode,
                    userDataPath: options.userDataPath,
                    channel: channel.currentChannel(),
                    canPromptTouchID: appdata.status() === AppDataStatus.LOADED && appdata.getAppData().loginOption.touchID && systemPreferences.canPromptTouchID(),
                    app: {
                        state: state.state()
                    },
                    server: {
                        serviceStatus: server.service.status(),
                        connectionStatus: server.connection.status(),
                        connectionInfo: server.connection.connectionInfo(),
                        staticInfo: server.connection.staticInfo(),
                    }
                }
            },
            initialize: state.appInitialize,
            login: state.login,
            serverForceStop: server.connection.kill,
            envChangedEvent: createProxyEmitter(func => {
                //此处的实现使用了一个简单的缓冲池结构，将三种不同的组件状态尽可能收纳在同一个事件中发出。
                //实现方式基于同步/异步结构。因为组件状态相互依赖且依赖方式为同步通知，因此将发送动作推延到1ms的异步后，确保同步周期内收集到所有事件。
                let e: AppEnvironmentChangedEvent | undefined = undefined
                state.stateChangedEvent.addEventListener(({ state }) => {
                    if(e === undefined) e = {}
                    e.app = { state }
                    waitForSend().finally()
                })
                server.connection.statusChangedEvent.addEventListener(({ status, info }) => {
                    if(e === undefined) e = {}
                    e.serverConnection = { status, info }
                    waitForSend().finally()
                })
                server.service.statusChangedEvent.addEventListener(({ status }) => {
                    if(e === undefined) e = {}
                    e.serverService = { status }
                    waitForSend().finally()
                })

                async function waitForSend() {
                    await sleep(1)
                    if(e !== undefined) {
                        func(e)
                        e = undefined
                    }
                }
            }),
            initializeUpdatedEvent: state.initializeEvent,
            wsToastEvent: server.connection.wsToastEvent
        },
        local: {
            importFile: f => local.file.importFile({filepath: f}),
            loadFile: local.file.loadFile,
            checkAndLoadFile: local.file.checkAndLoadFile,
            downloadExportFile: local.file.downloadExportFile,
            makeDragFile: local.fileDragManager.makeDragFile,
            cacheStatus: local.file.cacheStatus,
            cleanAllCacheFiles: local.file.cleanAllCacheFiles,
            fileWatcherStatus: async isOpen => {
                if(isOpen !== undefined) local.fileWatcher.setOpen(isOpen)
                return local.fileWatcher.status()
            },
            fileWatcherChangedEvent: local.fileWatcher.fileWatcherChangedEvent
        },
        window: {
            newWindow(url?: string) {
                window.createWindow(url)
            },
            close() {
                BrowserWindow.getFocusedWindow()?.close()
            },
            openSetting() {
                window.openSettingWindow()
            },
            openGuide() {
                window.openGuideWindow()
            },
            openNote() {
                window.openNoteWindow()
            }
        },
        setting: {
            appearance: {
                async get() {
                    return { theme: theme.getTheme() }
                },
                async set(value) {
                    await theme.setTheme(value.theme)
                }
            },
            behaviour: {
                async get() {
                    return appdata.getAppData().behaviourOption
                },
                async set(value) {
                    await appdata.saveAppData(d => {
                        d.behaviourOption.customBrowserList = value.customBrowserList
                        d.behaviourOption.externalBrowser = value.externalBrowser
                    })
                }
            },
            auth: {
                async get() {
                    const login = appdata.getAppData().loginOption
                    return {
                        hasPassword: login.password != null,
                        touchID: login.touchID,
                        fastboot: login.fastboot,
                        mode: login.mode,
                        remote: login.remote
                    }
                },
                async set(value) {
                    await appdata.saveAppData(d => {
                        if(value.password !== undefined) d.loginOption.password = value.password
                        if(value.touchID !== undefined) d.loginOption.touchID = value.touchID
                        if(value.fastboot !== undefined) d.loginOption.fastboot = value.fastboot
                        if(d.loginOption.mode === "remote" && value.remote) d.loginOption.remote = value.remote
                    })
                }
            },
            storage: {
                async get() {
                    return appdata.getAppData().storageOption
                },
                async set(value) {
                    await appdata.saveAppData(d => {
                        d.storageOption.cacheCleanIntervalDay = value.cacheCleanIntervalDay
                        d.storageOption.autoFileWatch = value.autoFileWatch
                        d.storageOption.fileWatchInitialize = value.fileWatchInitialize
                        d.storageOption.fileWatchMoveMode = value.fileWatchMoveMode
                        d.storageOption.fileWatchPaths = value.fileWatchPaths
                    })
                    await local.fileWatcher.restartIfOpen()
                }
            },
            channel: {
                list: channel.getChannelList,
                getCurrent: channel.currentChannel,
                getDefault: channel.getDefaultChannel,
                setDefault: channel.setDefaultChannel,
                toggle: channel.restartWithChannel
            }
        },
        remote: <any>undefined
    }
}

export function createMenuImpl() {

    async function popup( { requestId, items, options }: {requestId: number, items: MenuTemplateInIpc[], options?: { x: number; y: number }}, e: IpcMainInvokeEvent) {
        const window = BrowserWindow.fromWebContents(e.sender)!

        function mapItem(item: MenuTemplateInIpc): MenuTemplate {
            if((item.type === "normal" || item.type === "radio" || item.type === "checkbox") && item.eventId != undefined) {
                const { eventId, ...leave } = item
                return {
                    ...leave,
                    click() {
                        emitter.emit({requestId, eventId, window})
                    }
                }
            }else if(item.type === "submenu" && item.submenu.length > 0) {
                const { submenu, ...leave} = item
                return {...leave, submenu: submenu.map(mapItem)}
            }else{
                return item
            }
        }

        const finalItems = items.map(mapItem)

        const menu = Menu.buildFromTemplate(finalItems)
        
        menu.popup({window, ...(options || {})})
    }

    const emitter = createEmitter<{requestId: number, eventId: number, window: BrowserWindow}>()

    return {popup, emitter}
}