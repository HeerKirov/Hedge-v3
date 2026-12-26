<script setup lang="ts">
import { Starlight } from "@/components/universal"
import { FormEditKit } from "@/components/interaction"
import {
    TagNameAndOtherDisplay, TagAddressTypeDisplay, TagGroupTypeDisplay, TagLinkDisplay, TagExampleDisplay,
    DescriptionDisplay, SourceTagMappingDisplay
} from "@/components-business/form-display"
import {
    TagNameAndOtherEditor, TagAddressTypeEditor, TagGroupTypeEditor, TagLinkEditor, TagExampleEditor,
    DescriptionEditor, SourceTagMappingEditor
} from "@/components-business/form-editor"
import { useTagDetailPane } from "@/services/main/tag"

const { data, addressInfo, isRootNode, setName, setType, setGroup, setDescription, setLinks, setMappingSourceTags, setExamples } = useTagDetailPane()

</script>

<template>
    <div :class="$style.pane">
        <p v-if="addressInfo.address" :class="[$style.address, 'selectable']">{{addressInfo.address}}</p>
        <template v-if="data !== null">
            <section :class="$style.card">
                <FormEditKit :class="$style.name" :value="([data.name, data.otherNames, data.color] as const)" :set-value="setName">
                    <template #default="{ value: [name, otherNames, color] }">
                        <TagNameAndOtherDisplay :name="name" :other-names="otherNames" :color="color"/>
                    </template>
                    <template #edit="{ value: [name, otherNames, color], setValue, save }">
                        <TagNameAndOtherEditor :name="name" :other-names="otherNames" :color="color" :color-enabled="isRootNode" @update="setValue" @save="save"/>
                    </template>
                </FormEditKit>

                <div :class="$style.rows">
                    <div :class="$style.row">
                        <span :class="$style['row-label']">类型</span>
                        <FormEditKit :class="$style['row-value']" :value="data.type" :set-value="setType" save-once-updated>
                            <template #default="{ value }">
                                <TagAddressTypeDisplay :value="value"/>
                            </template>
                            <template #edit="{ value, setValue, save }">
                                <TagAddressTypeEditor :value="value" @update:value="setValue" @save="save"/>
                            </template>
                        </FormEditKit>
                    </div>
                    <div :class="$style.row">
                        <span :class="$style['row-label']">组别</span>
                        <FormEditKit :class="$style['row-value']" :value="[data.isSequenceGroup, data.isOverrideGroup] as const" :set-value="setGroup">
                            <template #default="{ value: [isSequenceGroup, isOverrideGroup] }">
                                <TagGroupTypeDisplay :is-sequence-group="isSequenceGroup" :is-override-group="isOverrideGroup" :member="addressInfo.member" :member-index="addressInfo.memberIndex"/>
                            </template>
                            <template #edit="{ value: [isSequenceGroup, isOverrideGroup], setValue }">
                                <TagGroupTypeEditor :is-sequence-group="isSequenceGroup" :is-override-group="isOverrideGroup" @update:is-sequence-group="v => setValue([v, isOverrideGroup])" @update:is-override-group="v => setValue([isSequenceGroup, v])"/>
                            </template>
                        </FormEditKit>
                    </div>
                </div>

                <Starlight v-if="data.score !== null" :class="$style.score" :value="data.score"/>
            </section>

            <section :class="$style.card">
                <FormEditKit :value="data.description" :set-value="setDescription">
                    <template #default="{ value }">
                        <DescriptionDisplay :value="value" new-skin/>
                    </template>
                    <template #edit="{ value, setValue, save }">
                        <DescriptionEditor :value="value" @update:value="setValue" @save="save"/>
                    </template>
                </FormEditKit>
            </section>

            <section :class="$style.section">
                <h3 :class="$style.label">标签链接</h3>
                <div :class="$style.card">
                    <FormEditKit :value="data.links" :set-value="setLinks">
                        <template #default="{ value }">
                            <TagLinkDisplay :value="value"/>
                        </template>
                        <template #edit="{ value, setValue, save }">
                            <TagLinkEditor :value="value" @update:value="setValue"/>
                        </template>
                    </FormEditKit>
                </div>
            </section>

            <section :class="$style.section">
                <h3 :class="$style.label">来源标签映射</h3>
                <div :class="$style.card">
                    <FormEditKit :value="data.mappingSourceTags" :set-value="setMappingSourceTags">
                        <template #default="{ value }">
                            <SourceTagMappingDisplay :value="value" direction="vertical"/>
                        </template>
                        <template #edit="{ value, setValue }">
                            <SourceTagMappingEditor :value="value" @update:value="setValue" direction="vertical"/>
                        </template>
                    </FormEditKit>
                </div>
            </section>

            <section :class="$style.section">
                <h3 :class="$style.label">示例</h3>
                <div :class="$style.card">
                    <FormEditKit :value="data.examples" :set-value="setExamples">
                        <template #default="{ value }">
                            <TagExampleDisplay :value="value"/>
                        </template>
                        <template #edit="{ value, setValue }">
                            <TagExampleEditor :value="value" @update:value="setValue"/>
                        </template>
                    </FormEditKit>
                </div>
            </section>
        </template>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4

.address
    margin: 0
    padding: 0 size.$spacing-1
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    line-height: 1.4
    word-break: break-all

.card
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.name
    > b
        display: block
        font-size: size.$font-size-h4
        font-weight: 650
        line-height: 1.3

    > i
        display: block
        margin: size.$spacing-1 0 0

    > i:empty
        display: none

.rows
    display: flex
    flex-direction: column
    margin-top: size.$spacing-3

.row
    display: flex
    align-items: flex-start
    gap: size.$spacing-3
    padding: size.$spacing-2 0
    min-width: 0

    & + &
        box-shadow: inset 0 var(--hairline) 0 var(--color-separator)

.row-label
    flex: 0 0 2.5em
    padding-top: 1px
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    line-height: 1.45

.row-value
    flex: 1 1 auto
    min-width: 0

    > p
        margin: 0
        line-height: 1.45

.score
    display: flex
    align-items: center
    margin-top: size.$spacing-2

.section
    display: flex
    flex-direction: column
    gap: size.$spacing-2

.label
    margin: 0
    padding: 0 size.$spacing-1
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    font-weight: 600
</style>
