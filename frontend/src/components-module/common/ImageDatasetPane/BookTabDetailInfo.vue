<script setup lang="ts">
import { toRef } from "vue"
import { FormEditKit } from "@/components/interaction"
import { Input } from "@/components/form"
import { Icon } from "@/components/universal"
import { TitleDisplay, DescriptionDisplay, TimeGroupDisplay, MetaTagListDisplay } from "@/components-business/form-display"
import { DescriptionEditor, FavoriteEditor, ScoreEditor } from "@/components-business/form-editor"
import { DetailBook } from "@/functions/http-client/api/book"
import { useSideBarDetailInfo } from "@/services/main/book"
import { computedEffect } from "@/utils/reactivity";

const props = defineProps<{book: DetailBook | null}>()

const data = toRef(props, "book")

const { setTitle, setScore, setFavorite, setDescription, openMetaTagEditor } = useSideBarDetailInfo(data)

const anyFromRelatedMetaTags = computedEffect(() => data.value?.authors.some(i => i.isExported === "FROM_RELATED") || data.value?.topics.some(i => i.isExported === "FROM_RELATED") || data.value?.tags.some(i => i.isExported === "FROM_RELATED"))

</script>

<template>
    <div v-if="!!data" :class="$style.pane">
        <div :class="$style.header">
            <span :class="$style.identity"><Icon icon="id-card"/><b class="selectable">{{data.id}}</b></span>
            <span :class="$style.count"><Icon icon="images"/>{{ data.imageCount }}个图像</span>
        </div>
        <section :class="$style.card">
            <FormEditKit :class="$style.title" :value="data.title" :set-value="setTitle">
                <template #default="{ value }">
                    <TitleDisplay :value="value"/>
                </template>
                <template #edit="{ value, setValue, save }">
                    <Input width="fullwidth" auto-focus :value="value" @update:value="setValue" @enter="save"/>
                </template>
            </FormEditKit>
            <div :class="$style.rating">
                <ScoreEditor :value="data.score" @update:value="setScore"/>
                <FavoriteEditor :value="data.favorite" @update:value="setFavorite"/>
            </div>
            <FormEditKit :value="data.description" :set-value="setDescription">
                <template #default="{ value }">
                    <DescriptionDisplay :value="value" new-skin/>
                </template>
                <template #edit="{ value, setValue, save }">
                    <DescriptionEditor :value="value" @update:value="setValue" enter-to-save @enter="save"/>
                </template>
            </FormEditKit>
        </section>
        <section :class="$style.card">
            <MetaTagListDisplay :topics="data.topics" :authors="data.authors" :tags="data.tags" self-is="COLLECTION" category="self" @edit="openMetaTagEditor"/>
        </section>
        <section v-if="anyFromRelatedMetaTags" :class="$style.card">
            <MetaTagListDisplay :topics="data.topics" :authors="data.authors" :tags="data.tags" self-is="COLLECTION" category="related"/>
        </section>
        <TimeGroupDisplay :class="$style.times" :update-time="data.updateTime" :create-time="data.createTime"/>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4

.header
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-2
    padding: 0 size.$spacing-1

.identity
    display: inline-flex
    align-items: center
    gap: size.$spacing-2

.count
    display: inline-flex
    align-items: center
    gap: 0.35em
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.card
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.title
    font-size: size.$font-size-h4
    font-weight: 650
    line-height: 1.3

    > p
        margin: 0
        padding: 0

.rating
    display: flex
    align-items: center
    justify-content: space-between
    margin: size.$spacing-2 0

.times
    padding: 0 size.$spacing-1
</style>
