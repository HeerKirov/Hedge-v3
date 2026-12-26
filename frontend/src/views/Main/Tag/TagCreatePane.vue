<script setup lang="ts">
import { Button } from "@/components/universal"
import { useTagCreatePane } from "@/services/main/tag"
import {
    TagNameAndOtherEditor, TagAddressTypeEditor, TagGroupTypeEditor, TagLinkEditor,
    DescriptionEditor, SourceTagMappingEditor, TagExampleEditor
} from "@/components-business/form-editor"

const { form, submit, addressInfo, isRootNode } = useTagCreatePane()

</script>

<template>
    <div :class="$style.pane">
        <p :class="$style.heading">新建标签</p>
        <p v-if="addressInfo.address" :class="[$style.address, 'selectable']">{{addressInfo.address}}</p>

        <section :class="$style.card">
            <TagNameAndOtherEditor v-model:name="form.name" v-model:other-names="form.otherNames" v-model:color="form.color" :color-enabled="isRootNode"/>
            <div :class="$style.rows">
                <div :class="$style.row">
                    <span :class="$style['row-label']">类型</span>
                    <div :class="$style['row-value']">
                        <TagAddressTypeEditor v-model:value="form.type"/>
                    </div>
                </div>
                <div :class="$style.row">
                    <span :class="$style['row-label']">组别</span>
                    <div :class="$style['row-value']">
                        <TagGroupTypeEditor v-model:is-sequence-group="form.isSequenceGroup" v-model:is-override-group="form.isOverrideGroup"/>
                    </div>
                </div>
            </div>
        </section>

        <section :class="$style.card">
            <DescriptionEditor v-model:value="form.description"/>
        </section>

        <section :class="$style.section">
            <h3 :class="$style.label">标签链接</h3>
            <div :class="$style.card">
                <TagLinkEditor v-model:value="form.links"/>
            </div>
        </section>

        <section :class="$style.section">
            <h3 :class="$style.label">来源标签映射</h3>
            <div :class="$style.card">
                <SourceTagMappingEditor v-model:value="form.mappingSourceTags" direction="vertical"/>
            </div>
        </section>

        <section :class="$style.section">
            <h3 :class="$style.label">示例</h3>
            <div :class="$style.card">
                <TagExampleEditor v-model:value="form.examples"/>
            </div>
        </section>

        <Button :class="$style.save" mode="light" type="success" icon="save" @click="submit">保存</Button>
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

.heading
    margin: 0
    padding: 0 size.$spacing-1
    font-size: size.$font-size-large
    font-weight: 650
    line-height: 1.3

.card
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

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
    padding-top: 6px
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    line-height: 1.45

.row-value
    flex: 1 1 auto
    min-width: 0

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

.save
    width: 100%
</style>
