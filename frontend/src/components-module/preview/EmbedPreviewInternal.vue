<script setup lang="ts">
import { useInterceptedKey } from "@/modules/keyboard"
import { usePreviewService } from "./context"
import ImagePreview from "./ImagePreview/ImagePreview.vue"

const { context, close } = usePreviewService()

useInterceptedKey("Escape", close)

</script>

<template>
    <ImagePreview v-if="context?.preview === 'image'" embed :context="context" @close="close"/>
</template>
