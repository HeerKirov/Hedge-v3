import { Ref } from "vue"
import { MenuItem } from "@/modules/popup-menu"
import { InspectContext } from "./context"

export function inspectViewModeMenuItems(inspect: InspectContext | undefined, viewMode: Ref<"row" | "grid">): MenuItem<undefined>[] {
    return [
        {type: "radio", checked: !inspect?.active.value && viewMode.value === "row", label: "列表模式", click: () => {
            inspect?.exit()
            viewMode.value = "row"
        }},
        {type: "radio", checked: !inspect?.active.value && viewMode.value === "grid", label: "网格模式", click: () => {
            inspect?.exit()
            viewMode.value = "grid"
        }},
        {type: "radio", checked: !!inspect?.active.value, label: "检视模式", click: () => inspect?.enter()},
    ]
}
