<script setup lang="ts">
import { useCurrentTab } from "@/modules/browser"

defineProps<{
    to: "top-bar" | "panel" | "entity-panel"
}>()

const { active } = useCurrentTab()!

</script>

<template>
    <!-- 页面还在标签栈里时保持挂载，非当前页只隐藏，避免侧栏/顶栏里的滚动和 DOM 状态被卸掉。 -->
    <Teleport :to="`#${to}`">
        <div :class="[$style.host, to === 'top-bar' ? $style['top-bar'] : $style.panel, {[$style.inactive]: !active}]"
             :aria-hidden="active ? undefined : true">
            <slot/>
        </div>
    </Teleport>
</template>

<style module lang="sass">
.host
    &.panel
        position: absolute
        inset: 0

        &.inactive
            visibility: hidden

    &.top-bar
        // 不能用 display:contents：宿主没有盒子时，顶栏的 drag 豁免落不到控件上。
        display: flex
        flex-wrap: nowrap
        align-items: center
        -webkit-app-region: none

        &.inactive
            display: none
</style>
