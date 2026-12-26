<script setup lang="ts">
defineProps<{
    title?: string
    description?: string
    indent?: boolean
    stack?: boolean
    check?: boolean
}>()
</script>

<template>
    <div :class="['setting-row', indent ? 'is-indent' : undefined, stack ? 'is-stack' : undefined, check ? 'is-check' : undefined]">
        <div class="setting-row-main">
            <div v-if="title || $slots.title" class="setting-row-title">
                <slot name="title">{{ title }}</slot>
            </div>
            <div v-if="description || $slots.description" class="setting-row-desc">
                <slot name="description">{{ description }}</slot>
            </div>
            <slot/>
        </div>
        <div v-if="$slots.control" class="setting-row-control">
            <slot name="control"/>
        </div>
    </div>
</template>
