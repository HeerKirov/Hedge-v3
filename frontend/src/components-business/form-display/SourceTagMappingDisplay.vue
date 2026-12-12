<script setup lang="ts">
import { SourceTagElement } from "@/components-business/element"
import { MappingSourceTag } from "@/functions/http-client/api/source-tag-mapping"
import { useDynamicPopupMenu } from "@/modules/popup-menu"
import { writeClipboard } from "@/modules/others"

defineProps<{
    value: MappingSourceTag[]
    direction?: "horizontal" | "vertical"
}>()

const menu = useDynamicPopupMenu<MappingSourceTag>(st => [
    {type: "normal", label: `复制"${st.code}"到剪贴板`, click: () => writeClipboard(st.code)},
    ...(st.name && st.name !== st.code ? [{type: "normal", label: `复制"${st.name}"到剪贴板`, click: () => writeClipboard(st.name!)} as const] : [])
])

</script>

<template>
    <div v-if="value.length > 0">
        <component v-for="item in value" :key="`${item.site}/${item.type}/${item.code}`" :is="direction === 'vertical' ? 'p' : 'span'" :class="{'mb-1': true, 'mr-1': direction !== 'vertical'}">
            <span class="has-text-secondary">[{{item.site}}]</span>
            <SourceTagElement :value="item" selectable @contextmenu="menu.popup(item)"/>
        </component>
    </div>
    <div v-else class="has-text-secondary">
        <b class="mr-1">·</b><i>没有来源标签</i>
    </div>
</template>
