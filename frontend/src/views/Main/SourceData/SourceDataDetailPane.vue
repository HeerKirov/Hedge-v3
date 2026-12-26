<script setup lang="ts">
import { ThumbnailImage, Icon } from "@/components/universal"
import { FormEditKit, ElementPopupMenu } from "@/components/interaction"
import { BasePane } from "@/components/layout"
import {
    SourceInfo, TitleDisplay, DescriptionDisplay, TimeGroupDisplay, SourceAdditionalInfoDisplay,
    SourceTagsDisplay, SourceBooksDisplay, SourceRelationsDisplay, SourceEditStatusDisplay, SourceLinksDisplay
} from "@/components-business/form-display"
import { SourceEditStatusEditor } from "@/components-business/form-editor"
import { useSourceDataDetailPane } from "@/services/main/source-data"
import { MenuItem } from "@/modules/popup-menu"

defineEmits<{
    (e: "close"): void
}>()

const { data, sourceDataPath, relatedImages, setSourceEditStatus, gotoIllust, openEditDialog } = useSourceDataDetailPane()

const gotoIllustMenu = <MenuItem<undefined>[]>[
    {type: "normal", label: "在新标签页打开", click: () => gotoIllust("newTab")},
    {type: "normal", label: "在新窗口打开", click: () => gotoIllust("newWindow")},
]

</script>

<template>
    <BasePane :show-close-button="false">
        <template #top>
            <ThumbnailImage :file="relatedImages?.length ? relatedImages[0].filePath.thumbnail : null" :aspect="1"/>
            <p :class="$style.locate">
                <ElementPopupMenu v-if="relatedImages?.length" position="bottom" :offset-y="5" :items="gotoIllustMenu" v-slot="{ setEl, popup }">
                    <a :ref="setEl" class="no-wrap" @click="gotoIllust()" @contextmenu="popup">
                        {{relatedImages.length > 1 ? `在图库查看全部的${relatedImages.length}个项目` : '在图库查看此项目'}}
                        <Icon icon="angle-double-right"/>
                    </a>
                </ElementPopupMenu>
                <i v-else>没有与此关联的图库项目</i>
            </p>
        </template>

        <div v-if="data !== null" :class="$style.pane">
            <section :class="$style.card">
                <SourceInfo :source="sourceDataPath"/>
                <FormEditKit :class="$style.status" :value="data.status" :set-value="setSourceEditStatus" save-once-updated>
                    <template #default="{ value }">
                        <a :class="$style.edit" @click="openEditDialog"><Icon icon="edit"/>编辑</a>
                        <SourceEditStatusDisplay :value="value"/>
                    </template>
                    <template #edit="{ value, setValue }">
                        <a :class="$style.edit" @click="openEditDialog"><Icon icon="edit"/>编辑</a>
                        <SourceEditStatusEditor :value="value" @update:value="setValue"/>
                    </template>
                </FormEditKit>
            </section>
            <section :class="$style.card">
                <TitleDisplay v-if="data.title" :value="data.title" @dblclick="openEditDialog"/>
                <DescriptionDisplay v-if="data.description" :value="data.description" new-skin @dblclick="openEditDialog"/>
                <SourceRelationsDisplay v-if="data.relations.length" :value="data.relations" @dblclick="openEditDialog"/>
                <SourceBooksDisplay v-if="data.books.length" :value="data.books" @dblclick="openEditDialog"/>
                <SourceTagsDisplay v-if="data.tags.length" :site="data.sourceSite" :value="data.tags" @dblclick="openEditDialog"/>
                <SourceLinksDisplay v-if="data.links.length" :value="data.links" @dblclick="openEditDialog"/>
                <SourceAdditionalInfoDisplay v-if="data.additionalInfo.length" :value="data.additionalInfo" @dblclick="openEditDialog"/>
                <TimeGroupDisplay v-if="data.publishTime" :class="$style.times" :publish-time="data.publishTime" :create-time="data.createTime" :update-time="data.updateTime"/>
            </section>
        </div>
        <p v-else :class="$style.empty">选择一项来源数据以查看详情</p>
    </BasePane>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.locate
    width: 100%
    margin: size.$spacing-2 0 0
    text-align: right
    font-size: size.$font-size-small

    i
        color: var(--color-text-secondary)
        font-style: normal

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4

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
