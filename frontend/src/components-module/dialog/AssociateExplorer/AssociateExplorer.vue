<script setup lang="ts">
import { AssociateExplorerProps } from "./context"
import AssociateEditor from "./AssociateEditor.vue"

const props = defineProps<{
    p: AssociateExplorerProps
}>()

const emit = defineEmits<{
    (e: "close"): void
}>()

const close = () => emit("close")

const saved = () => {
    props.p.onSucceed?.()
    emit("close")
}

</script>

<template>
    <AssociateEditor :id="p.illustId" :add-ids="p.addIds" :mode="p.addMode" @close="close" @saved="saved"/>
</template>
