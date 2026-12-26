<script setup lang="ts">
import { ref } from "vue"
import { Input } from "@/components/form"
import { Button } from "@/components/universal"
import { ElementPopupMenu } from "@/components/interaction"
import { useMessageBox } from "@/modules/message-box"
import { MenuItem } from "@/modules/popup-menu"
import { FolderType } from "@/functions/http-client/api/folder"
import { computedMutable } from "@/utils/reactivity"
import { useFolderTreeContext } from "./context"

const props = defineProps<{
    parentId: number | null
    ordinal: number
    type: FolderType | undefined
    indent: number
}>()

const message = useMessageBox()

const { mode, emit } = useFolderTreeContext()

const selectMenuItems = <MenuItem<undefined>[]>[
    {type: "normal", label: "节点", click: () => type.value = "NODE"},
    {type: "normal", label: "目录", click: () => type.value = "FOLDER"},
]

const title = ref<string>("")

const type = computedMutable<FolderType>(() => props.type ?? "FOLDER")

const submit = () => {
    if(!title.value.trim()) {
        message.showOkMessage("prompt", "不合法的标题。", "标题不能为空。")
        return
    }
    emit.create({title: title.value, type: type.value, parentId: props.parentId, ordinal: props.ordinal})
}

const cancel = () => emit.updateEditPosition(undefined)

</script>

<template>
    <tr :class="['selected', $style.row]">
        <td :colspan="mode === 'std' ? 5 : 3" :class="$style.cell">
            <div :class="$style.inner">
                <span :style="{'padding-left': `${indent * 1.7}em`}" :class="$style.indent"/>
                <ElementPopupMenu :items="selectMenuItems" position="bottom" align="left" v-slot="{ setEl, popup }">
                    <Button :ref="setEl" size="small" @click="popup" square :icon="type === 'FOLDER' ? 'folder' : 'angle-right'"/>
                </ElementPopupMenu>
                <Input size="small" :placeholder="`${type === 'FOLDER' ? '目录' : '节点'}标题`" v-model:value="title" @enter="submit" auto-focus/>
                <Button class="ml-2" size="small" icon="check" @click="submit">保存</Button>
                <Button class="ml-1" size="small" icon="times" @click="cancel">取消</Button>
            </div>
        </td>
    </tr>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.row td
    padding: size.$spacing-1 size.$spacing-2

.inner
    display: flex
    align-items: center
    gap: size.$spacing-1

.indent
    display: inline-block
    flex: 0 0 auto
</style>
