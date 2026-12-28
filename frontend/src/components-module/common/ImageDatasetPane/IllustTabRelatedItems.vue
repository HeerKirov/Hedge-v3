<script setup lang="ts">
import { toRef } from "vue"
import { Icon, ThumbnailImage, GridImages, Block } from "@/components/universal"
import { SimpleFolder } from "@/functions/http-client/api/folder"
import { SimpleBook } from "@/functions/http-client/api/book"
import { useSideBarRelatedItems } from "@/services/main/illust"
import { usePopupMenu } from "@/modules/popup-menu"
import { useAssets } from "@/functions/app"

const props = defineProps<{
    detailId: number,
    type: "IMAGE" | "COLLECTION"
    scene?: "CollectionDetail" | "CollectionPane"
}>()

const emit = defineEmits<{
    (e: "backTab"): void
}>()

const detailId = toRef(props, "detailId")
const illustType = toRef(props, "type")

const { data, openCollection, openAssociate, openAssociateItem, openBook, openFolder } = useSideBarRelatedItems(detailId, illustType, props.scene, () => emit("backTab"))

const { assetsUrl } = useAssets()

const collectionPopupMenu = usePopupMenu<number>([
    {type: "normal", label: "在新标签页打开集合", enabled: !!openCollection, click: i => openCollection!(i, "newTab")},
    {type: "normal", label: "在新窗口打开集合", enabled: !!openCollection, click: i => openCollection!(i, "newWindow")}
])

const bookPopupMenu = usePopupMenu<SimpleBook>([
    {type: "normal", label: "在新标签页打开此画集", enabled: !!openBook, click: b => openBook!(b, "newTab")},
    {type: "normal", label: "在新窗口打开此画集", enabled: !!openBook, click: b => openBook!(b, "newWindow")}
])

const folderPopupMenu = usePopupMenu<SimpleFolder>([
    {type: "normal", label: "在新标签页打开此文件夹", enabled: !!openFolder, click: f => openFolder!(f, "newTab")},
    {type: "normal", label: "在新窗口打开此文件夹", enabled: !!openFolder, click: f => openFolder!(f, "newWindow")}
])

</script>

<template>
    <div :class="$style.pane">
        <p :class="[$style.back, $style.clickable]" @click="$emit('backTab')">
            <a><Icon icon="angle-left"/></a>
            <Icon icon="id-card"/>
            <b class="selectable">{{detailId}}</b>
        </p>
        <section v-if="data?.collection && scene !== 'CollectionPane'" :class="$style.section">
            <h3 :class="$style.label">所属集合</h3>
            <div :class="$style.card">
                <p :class="$style.identity"><Icon icon="id-card"/><b class="selectable">{{data.collection.id}}</b></p>
                <ThumbnailImage class="is-cursor-pointer" max-height="12rem" :file="data.collection.filePath.sample" :num-tag-value="data.collection.childrenCount" @click="openCollection?.(data.collection.id)" @contextmenu="collectionPopupMenu.popup(data.collection.id)"/>
            </div>
        </section>
        <section v-if="data?.children?.length && scene !== 'CollectionDetail'" :class="$style.section">
            <h3 :class="$style.label">集合子项</h3>
            <div :class="$style.card">
                <div :class="$style['children-items']" @click="openCollection?.(detailId)" @contextmenu="collectionPopupMenu.popup(detailId)">
                    <Block v-for="item in data.children" :key="item.id">
                        <img :src="assetsUrl(item.filePath.sample)" :alt="`child item ${item.id}`"  draggable="false"/>
                    </Block>
                    <div v-if="data.children.length < data.childrenCount" class="secondary-text has-text-centered">等{{data.childrenCount}}项</div>
                </div>
            </div>
        </section>
        <section v-if="data?.books?.length" :class="$style.section">
            <h3 :class="$style.label">所属画集</h3>
            <div :class="$style.card">
                <Block v-for="book in data.books" :key="book.id" :class="$style['book-item']" @click="openBook?.(book)" @contextmenu="bookPopupMenu.popup(book)">
                    <div :class="$style.info">{{book.title}}</div>
                    <img v-if="book.filePath !== null" :src="assetsUrl(book.filePath.thumbnail)" :alt="book.title"  draggable="false"/>
                </Block>
            </div>
        </section>
        <section v-if="data?.associates?.length" :class="$style.section">
            <div :class="$style['label-row']">
                <h3 :class="$style.label">关联组</h3>
                <a v-if="openAssociate" @click="openAssociate"><Icon icon="eye"/>查看全部项目</a>
            </div>
            <div :class="$style.card">
                <GridImages :images="data.associates.map(i => i.filePath.sample)" :column-num="3" :clickable="!!openAssociateItem" @click="(_, i) => openAssociateItem?.(data!.associates, i)"/>
            </div>
        </section>
        <section v-if="data?.folders?.length" :class="$style.section">
            <h3 :class="$style.label">已加入的目录</h3>
            <div :class="$style.card">
                <p v-for="folder in data.folders" :key="folder.id" :class="[$style['folder-row'], $style.clickable]" @click="openFolder?.(folder)" @contextmenu="folderPopupMenu.popup(folder)">
                    <Icon icon="folder"/>
                    {{folder.address.join("/")}}
                </p>
            </div>
        </section>
        <p v-if="data && !(data.books.length || data.collection || data.associates.length || data.folders.length || data.children.length)" :class="$style.empty">没有相关的项目</p>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"
@use "@/styles/base/color"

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

.label-row
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-2

    a
        display: inline-flex
        align-items: center
        gap: 0.35em
        font-size: size.$font-size-small

.card
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.identity
    display: flex
    align-items: center
    gap: size.$spacing-2
    margin: 0 0 size.$spacing-2

.children-items
    display: flex
    width: 100%
    aspect-ratio: 3
    max-height: 100px
    overflow-x: auto
    overflow-y: hidden
    gap: size.$spacing-1
    cursor: pointer
    &::-webkit-scrollbar
        display: none

    img
        aspect-ratio: 4/5
        height: 100%
        flex-shrink: 0
        border-radius: size.$radius-size-large
        object-fit: cover

.book-item
    position: relative
    margin-bottom: size.$spacing-2
    cursor: pointer
    aspect-ratio: 3
    width: 100%
    max-height: 100px
    overflow: hidden

    &:last-child
        margin-bottom: 0

    > .info
        position: absolute
        bottom: 0
        left: 0
        right: 0
        max-height: 100%
        padding: size.$spacing-1 size.$spacing-2
        overflow-y: auto
        white-space: nowrap
        box-sizing: border-box
        background: linear-gradient(to top, rgba(0, 0, 0, 50%), rgba(0, 0, 0, 0%))
        color: color.$light-mode-text-inverted-color
        font-weight: 700
        text-shadow: 1px 1px 2px rgba(0, 0, 0, 50%)
        &::-webkit-scrollbar
            display: none

    > img
        width: 100%
        height: 100%
        object-fit: cover
        border-radius: size.$radius-size-large

.folder-row
    display: flex
    align-items: center
    gap: size.$spacing-2
    margin: 0
    overflow: hidden
    text-overflow: ellipsis
    white-space: nowrap

    & + &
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
