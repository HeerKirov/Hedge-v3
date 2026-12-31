import { onUnmounted, watch } from "vue"
import { useServerStatus } from "@/functions/app"

/**
 * 服务连接从断开恢复为 OPEN 后，重新拉取当前页已经打开的列表和详情。
 * 首次连上不会触发，避免和页面自己的首次请求叠一次。
 */
export function useRefreshOnReconnect(refresh: () => void) {
    const server = useServerStatus()
    let disconnected = server.value.connectionStatus !== "OPEN"

    const stop = watch(() => server.value.connectionStatus, status => {
        if(status === "OPEN") {
            if(disconnected) refresh()
            disconnected = false
        }else{
            disconnected = true
        }
    })

    onUnmounted(stop)
}
