import { remoteIpcClient } from "@/functions/ipc-client"

export interface WindowManager {
    newWindow(): void
    newWindow(url: string): void
    close(): void
    openSetting(): void
    openGuide(): void
    openNote(): void
}

export const windowManager: WindowManager = remoteIpcClient.window
