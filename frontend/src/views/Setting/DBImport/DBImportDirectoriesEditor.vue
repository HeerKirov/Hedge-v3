<script setup lang="ts">
import { Icon } from "@/components/universal"
import { dialogManager } from "@/modules/dialog"

const props = defineProps<{
    value: string[]
}>()

const emit = defineEmits<{
    (e: "update:value", value: string[]): void
}>()

const removeAt = (idx: number) => {
    emit("update:value", [...props.value.slice(0, idx), ...props.value.slice(idx + 1)])
}

const selectLocation = async () => {
    const location = await dialogManager.openDialog({
        title: "选择本地目录",
        properties: ["openDirectory", "createDirectory", "multiSelections"],
    })
    if(location) {
        const paths = location.filter(path => !props.value.includes(path))
        emit("update:value", [...props.value, ...paths])
    }
}

</script>

<template>
    <div class="setting-path-list">
        <div v-for="(v, idx) in value" :key="v" class="setting-path-item">
            <Icon icon="folder"/>
            <code class="selectable">{{v}}</code>
            <a @click="removeAt(idx)"><Icon icon="times"/></a>
        </div>
        <div class="setting-path-item">
            <a @click="selectLocation"><Icon class="mr-1" icon="folder-open"/>选择文件夹…</a>
        </div>
    </div>
</template>
