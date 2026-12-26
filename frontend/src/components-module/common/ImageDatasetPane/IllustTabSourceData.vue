<script setup lang="ts">
import { computed, toRef } from "vue"
import { Icon } from "@/components/universal"
import { FormEditKit } from "@/components/interaction"
import {
    SourceInfo, SourceEditStatusDisplay, TitleDisplay, DescriptionDisplay, TimeGroupDisplay,
    SourceRelationsDisplay, SourceBooksDisplay, SourceTagsDisplay, SourceLinksDisplay, SourceAdditionalInfoDisplay
} from "@/components-business/form-display"
import { SourceIdentityEditor, SourceEditStatusEditor } from "@/components-business/form-editor"
import { useSideBarSourceData } from "@/services/main/illust"

const props = defineProps<{detailId: number, type: "IMAGE" | "COLLECTION"}>()

const emit = defineEmits<{
    (e: "backTab"): void
}>()

const detailId = toRef(props, "detailId")

const { data, sourceDataPath, setSourceStatus, setSourceDataPath, openSourceDataEditor } = useSideBarSourceData(detailId, () => emit("backTab"))

const hasSourceContent = computed(() => {
    const source = data.value
    if(source === null || source.source === null) return false
    return !!(source.title || source.description || source.relations.length || source.books.length || source.tags.length || source.links.length || source.additionalInfo.length || source.publishTime)
})

</script>

<template>
    <div :class="$style.pane">
        <p :class="[$style.back, $style.clickable]" @click="$emit('backTab')">
            <a><Icon icon="angle-left"/></a>
            <Icon icon="id-card"/>
            <b class="selectable">{{detailId}}</b>
        </p>
        <template v-if="data !== null">
            <section :class="$style.card">
                <FormEditKit :value="sourceDataPath!" :set-value="setSourceDataPath">
                    <template #default="{ value }">
                        <SourceInfo :source="value"/>
                    </template>
                    <template #edit="{ value, setValue, save }">
                        <SourceIdentityEditor :source="value" @update:source="setValue" @enter="save"/>
                    </template>
                </FormEditKit>
                <FormEditKit v-if="!!sourceDataPath" :class="$style.status" :value="data.status" :set-value="setSourceStatus" save-once-updated>
                    <template #default="{ value }">
                        <a :class="$style.edit" @click="openSourceDataEditor"><Icon icon="edit"/>编辑</a>
                        <SourceEditStatusDisplay :value="value"/>
                    </template>
                    <template #edit="{ value, setValue }">
                        <a :class="$style.edit" @click="openSourceDataEditor"><Icon icon="edit"/>编辑</a>
                        <SourceEditStatusEditor :value="value" @update:value="setValue"/>
                    </template>
                </FormEditKit>
            </section>
            <section v-if="hasSourceContent && data.source !== null" :class="$style.card">
                <TitleDisplay v-if="data.title" :value="data.title" @dblclick="openSourceDataEditor"/>
                <DescriptionDisplay v-if="data.description" :value="data.description" new-skin @dblclick="openSourceDataEditor"/>
                <SourceRelationsDisplay v-if="data.relations.length" :value="data.relations" @dblclick="openSourceDataEditor"/>
                <SourceBooksDisplay v-if="data.books.length" :value="data.books" @dblclick="openSourceDataEditor"/>
                <SourceTagsDisplay v-if="data.tags.length" :site="data.source.sourceSite" :value="data.tags" @dblclick="openSourceDataEditor"/>
                <SourceLinksDisplay v-if="data.links.length" :value="data.links" @dblclick="openSourceDataEditor"/>
                <SourceAdditionalInfoDisplay v-if="data.additionalInfo.length" :value="data.additionalInfo" @dblclick="openSourceDataEditor"/>
                <TimeGroupDisplay v-if="data.publishTime" :class="$style.times" :publish-time="data.publishTime"/>
            </section>
        </template>
        <p v-else-if="type === 'COLLECTION'" :class="$style.empty">集合没有来源数据</p>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4

.back
    display: flex
    align-items: center
    gap: size.$spacing-2
    margin: 0
    padding: 0 size.$spacing-1

.clickable
    cursor: pointer

.card
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.status
    display: block
    margin-top: size.$spacing-3

.edit
    float: right
    display: inline-flex
    align-items: center
    gap: 0.35em

.times
    margin-top: size.$spacing-2

.empty
    display: flex
    align-items: center
    justify-content: center
    min-height: 120px
    padding: size.$spacing-4
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    text-align: center
</style>
