<script setup lang="ts">
defineProps<{
    title?: string
    description?: string
    padded?: boolean
}>()
</script>

<template>
    <section>
        <h2 v-if="title" class="setting-section-title">{{ title }}</h2>
        <p v-if="description" class="setting-section-desc">{{ description }}</p>
        <div :class="['setting-card', padded ? 'is-padded' : undefined]">
            <slot/>
        </div>
    </section>
</template>
