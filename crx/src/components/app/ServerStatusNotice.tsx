import { memo } from "react"
import { styled } from "styled-components"
import { useServerHealth } from "@/hooks/server"
import { CSS_COLORS, FONT_SIZES, RADIUS_SIZES, SPACINGS } from "@/styles"


export const ServerStatusNotice = memo(function ServerStatusNotice() {
    const { health } = useServerHealth()

    return <HealthDiv $status={health}>
        <span className="label">服务端</span>
        <span className="status">{health}</span>
    </HealthDiv>
})


const HealthDiv = styled.div<{ $status: "NOT_INITIALIZED" | "INITIALIZING" | "LOADING" | "READY" | "DISCONNECTED" | "UNKNOWN" }>`
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${SPACINGS[2]};
    padding: ${SPACINGS[2]} ${SPACINGS[3]};
    border-radius: ${RADIUS_SIZES["very-large"]};
    background-color: ${CSS_COLORS["grouped"]};
    font-size: ${FONT_SIZES["small"]};
    .label {
        color: ${CSS_COLORS["secondary-text"]};
        font-weight: 600;
        letter-spacing: 0.04em;
    }
    .status {
        font-weight: 650;
        color: ${p => CSS_COLORS[p.$status === "READY" ? "success" : p.$status === "DISCONNECTED" ? "danger" : "warning"]};
    }
`
