/**
 * 计算虚拟视图导航后的滚动位置。
 * 目标已完整可见时返回null；邻近跳转只把目标滚进视野；远距离跳转尽量把目标放到视口中间。
 */
export function resolveNavigateScrollTop(row: number, unitHeight: number, top: number, height: number, totalHeight: number): number | null {
    if(unitHeight <= 0 || height <= 0) return null

    const innerFirst = Math.ceil(top / unitHeight)
    const innerLast = Math.floor((top + height) / unitHeight)
    if(row >= innerFirst && row < innerLast) return null

    const maxTop = Math.max(0, totalHeight - height)
    const adjacent = row === innerFirst - 1 || row === innerLast
    if(adjacent) {
        if(row < innerFirst) return clampScrollTop(row * unitHeight, maxTop)
        return clampScrollTop((row + 1) * unitHeight - height, maxTop)
    }

    const centered = row * unitHeight - (height - unitHeight) / 2
    return clampScrollTop(centered, maxTop)
}

function clampScrollTop(value: number, maxTop: number) {
    return Math.min(maxTop, Math.max(0, value))
}
