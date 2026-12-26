<script setup lang="ts">
import { computed } from "vue"
import { Icon, GridImages } from "@/components/universal"
import { Input } from "@/components/form"
import { FormEditKit } from "@/components/interaction"
import { DescriptionDisplay, TimeGroupDisplay } from "@/components-business/form-display"
import { DescriptionEditor } from "@/components-business/form-editor"
import { useFolderPane } from "@/services/main/folder"

const { data, exampleThumbnailFiles, setTitle, setDescription, openDetail } = useFolderPane()

const address = computed(() => data.value?.parentAddress?.length ? data.value.parentAddress.join(" / ") : null)

</script>

<template>
    <div v-if="data !== null" :class="$style.pane">
        <p v-if="address" :class="[$style.address, 'selectable']">{{address}}</p>

        <section :class="$style.card">
            <FormEditKit :class="$style.title" :value="data.title" :set-value="setTitle">
                <template #default="{ value }">
                    <span class="selectable">{{value}}</span>
                </template>
                <template #edit="{ value, setValue, save }">
                    <Input placeholder="标题" width="fullwidth" :value="value" @update:value="setValue" @enter="save" auto-focus/>
                </template>
            </FormEditKit>
            <div :class="$style.meta">
                <span :class="$style['meta-item']">
                    <Icon :icon="data.type === 'FOLDER' ? 'folder' : 'angle-right'"/>
                    {{data.type === 'FOLDER' ? '目录' : '节点'}}
                </span>
                <span v-if="data.type === 'FOLDER'" :class="$style['meta-item']">{{data.imageCount ?? 0}}项</span>
                <span v-if="data.pinned" :class="$style['meta-item']"><Icon icon="thumbtack"/>已固定</span>
            </div>
        </section>

        <section :class="$style.card">
            <FormEditKit :value="data.description" :set-value="setDescription">
                <template #default="{ value }">
                    <DescriptionDisplay :value="value" new-skin/>
                </template>
                <template #edit="{ value, setValue, save }">
                    <DescriptionEditor :value="value" @update:value="setValue" enter-to-save @enter="save"/>
                </template>
            </FormEditKit>
        </section>

        <section v-if="data.type === 'FOLDER'" :class="$style.section">
            <h3 :class="$style.label">预览</h3>
            <div :class="$style.card">
                <GridImages v-if="exampleThumbnailFiles.length" :images="exampleThumbnailFiles" :column-num="3"/>
                <p v-else :class="$style['preview-empty']">没有可预览的内容</p>
                <div :class="$style.action">
                    <a @click="openDetail">查看此目录的所有内容 <Icon icon="angle-double-right"/></a>
                </div>
            </div>
        </section>

        <TimeGroupDisplay :class="$style.times" :create-time="data.createTime" :update-time="data.updateTime"/>
    </div>
    <p v-else :class="$style.empty">选择一个目录或节点以查看详情</p>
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

.title
    font-size: size.$font-size-h4
    font-weight: 650
    line-height: 1.3

.meta
    display: flex
    flex-wrap: wrap
    align-items: center
    gap: size.$spacing-2 size.$spacing-3
    margin-top: size.$spacing-2
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.meta-item
    display: inline-flex
    align-items: center
    gap: 0.35em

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

.preview-empty
    margin: 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.action
    margin-top: size.$spacing-2
    text-align: right

.times
    padding: 0 size.$spacing-1

.empty
    display: flex
    align-items: center
    justify-content: center
    min-height: 160px
    padding: size.$spacing-4
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    text-align: center
</style>
