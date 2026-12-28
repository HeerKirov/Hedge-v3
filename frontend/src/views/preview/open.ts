import { windowManager } from "@/modules/window"

export function openImagesInPreviewWindow(imageIds: number[], focusIndex?: number) {
    const encodedImageIds = encodeURIComponent(window.btoa(JSON.stringify(imageIds)))
    const encodedFocusIndex = focusIndex !== undefined ? encodeURIComponent(String(focusIndex)) : ""
    windowManager.newWindow(`/preview?imageIds=${encodedImageIds}&focusIndex=${encodedFocusIndex}`)
}
