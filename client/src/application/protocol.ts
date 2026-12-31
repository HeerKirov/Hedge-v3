import { createReadStream } from "fs"
import { app, BrowserWindow, protocol } from "electron"
import { lookup } from "mime-types"
import { WindowManager } from "@/application/window"
import { StateManager, AppState } from "@/components/state"
import { LocalManager } from "@/components/local"
import { maps } from "@/utils/types"
import { getNodePlatform } from "@/utils/process"
import { statOrNull } from "@/utils/fs"

/**
 * 在任何 await 之前调用。ready 发出后再注册 scheme 会失败，冷启动的 open-url / second-instance 也会错过。
 * 返回的函数在 stateManager、windowManager 创建后调用，用来处理此前缓存的链接。
 * 未拿到单实例锁时退出进程并返回 undefined。
 */
export function registerProtocol(): ((stateManager: StateManager, windowManager: WindowManager) => void) | undefined {
    protocol.registerSchemesAsPrivileged([
        { scheme: "archive", privileges: { stream: true, supportFetchAPI: true, standard: true } }
    ])

    app.setAsDefaultProtocolClient("hedge")

    const pendingUrls: string[] = []
    let deliver: ((originUrl: string) => void) | undefined

    function receiveDeepLink(originUrl: string) {
        if(deliver === undefined) {
            pendingUrls.push(originUrl)
        }else{
            deliver(originUrl)
        }
    }

    const gotTheLock = app.requestSingleInstanceLock()
    if(!gotTheLock) {
        app.quit()
        return
    }

    if(getNodePlatform() === "darwin") {
        app.on("open-url", (_, originUrl) => receiveDeepLink(originUrl))
        app.on("second-instance", () => {
            const win = BrowserWindow.getAllWindows()[0]
            if(win) {
                if(win.isMinimized()) win.restore()
                win.focus()
            }
        })
    }else{
        app.on("second-instance", (_, commandLine, __) => {
            const originUrl = commandLine.pop()!
            receiveDeepLink(originUrl)
        })
    }

    return (stateManager, windowManager) => {
        let cachePool: string[] | undefined

        deliver = originUrl => {
            if(stateManager.state() === "READY") {
                processUrl(originUrl, windowManager)
            }else if(cachePool === undefined) {
                cachePool = [originUrl]
                const changed = ({ state }: {state: AppState}) => {
                    if(state === "READY") {
                        stateManager.stateChangedEvent.removeEventListener(changed)
                        cachePool?.forEach(url => processUrl(url, windowManager))
                        cachePool = undefined
                    }
                }
                stateManager.stateChangedEvent.addEventListener(changed)
            }else{
                cachePool.push(originUrl)
            }
        }

        for(const originUrl of pendingUrls) {
            deliver(originUrl)
        }
        pendingUrls.length = 0
    }
}

function processUrl(originUrl: string, windowManager: WindowManager) {
    const url = new URL(originUrl)
    if(url.pathname === "/new-tab") {
        const existWin = windowManager.getAllWindows().find(win => new URL(win.webContents.getURL()).hash.substring(1) === "/main")
        if(existWin !== undefined) {
            existWin.webContents.send("/remote/tabs/control", {type: "NEW_TAB", ...maps.parse([...url.searchParams.entries()])})
            if(getNodePlatform() !== "darwin") {
                if(existWin.isMinimized()) existWin.restore()
                existWin.focus()
            }
        }else{
            windowManager.createWindow(`/main${url.search}`)
        }
    }else{
        console.log("open url", originUrl)
    }
}

export function registerRendererProtocol(local: LocalManager) {
    const prefix = "archive://"
    protocol.handle("archive", async req => {
        const url = decodeURIComponent(req.url.substring(prefix.length).split("?")[0])
        const res = await local.file.loadFile(url)
        if(res.ok) {
            return seekableResponse(res.data, req)
            // return net.fetch(`file://${res.data}`, req)
        }else if(res.code === "FILE_NOT_FOUND") {
            return new Response("File not found.", {
                status: 404,
                headers: { "content-type": "text/plain" }
            })
        }else{
            return new Response(res.message, {
                status: 500,
                headers: { "content-type": "text/plain" }
            })
        }
    })
}

async function seekableResponse(filePath: string, req: Request) {
    try {
        const mimeType = lookup(filePath) || "application/octet-stream"

        const stat = (await statOrNull(filePath))!
        const fileSize = stat.size
        const range = req.headers.get("range")

        const headers: Record<string, string> = {
            "Content-Type": mimeType,
            "Accept-Ranges": "bytes"
        }

        if (range) {
            const parts = range.replace(/bytes=/, "").split("-")
            const start = parseInt(parts[0], 10)
            const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1

            if (start >= fileSize || end >= fileSize) {
                return new Response(null, { status: 416, headers })
            }

            const chunkSize = end - start + 1

            const stream = createReadStream(filePath, { start, end })

            headers["Content-Range"] = `bytes ${start}-${end}/${fileSize}`
            headers["Content-Length"] = chunkSize.toString()

            return new Response(stream as any, {status: 206, headers})
        } else {
            const stream = createReadStream(filePath)
            headers["Content-Length"] = fileSize.toString()

            return new Response(stream as any, {status: 200, headers})
        }
    } catch (error) {
        return new Response("Internal Server Error: " + (error as Error).message, { status: 500 })
    }
}