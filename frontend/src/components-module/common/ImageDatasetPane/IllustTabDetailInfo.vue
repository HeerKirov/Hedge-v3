<script setup lang="ts">
import { computed, toRef } from "vue"
import { FormEditKit } from "@/components/interaction"
import { Icon, Block, NumBadge } from "@/components/universal"
import { TagmeInfo, DescriptionDisplay, PartitionTimeDisplay, MetaTagListDisplay, FileInfoDisplay, SourceInfo, IdAndFileNameDisplay } from "@/components-business/form-display"
import { DateEditor, DateTimeEditor, FavoriteEditor, ScoreEditor, SourceIdentityEditor, TagmeEditor } from "@/components-business/form-editor"
import { DescriptionEditor } from "@/components-business/form-editor"
import { SimpleBook } from "@/functions/http-client/api/book"
import { SimpleFolder } from "@/functions/http-client/api/folder"
import { useAssets } from "@/functions/app"
import { usePopupMenu } from "@/modules/popup-menu"
import { useSideBarDetailInfo } from "@/services/main/illust"

const props = defineProps<{
    detailId: number
    scene?: "CollectionDetail" | "CollectionPane"
}>()

defineEmits<{
    (e: "setTab", tab: "related" | "source"): void
}>()

const detailId = toRef(props, "detailId")

const { assetsUrl } = useAssets()

const { data, loading, setScore, setFavorite, setDescription, openMetaTagEditor, setTime, setTagme, setSourceDataPath, openCollection, openBook, openFolder, openAssociate } = useSideBarDetailInfo(detailId)

const anyRelatedItems = computed(() => data.value !== null && ((data.value.parent && props.scene !== 'CollectionPane') || (data.value.children?.length && props.scene !== 'CollectionDetail') || data.value.books.length || data.value.folders.length || data.value.associateCount))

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

defineExpose({
    anyRelatedItems,
    anySource: computed(() => !!data.value?.source)
})

</script>

<template>
    <div v-if="!!data" :class="$style.pane">
        <div :class="$style.header">
            <IdAndFileNameDisplay :id="data.id" :fileName="data.fileName" :lock-in="scene === 'CollectionDetail' ? 'id' : undefined"/>
            <span v-if="data.type === 'COLLECTION'" :class="$style.count"><Icon icon="images"/>{{ data.childrenCount }}项</span>
        </div>
        <div :class="$style.container">
            <div :class="$style.item">
                <section :class="$style.card">
                    <div :class="$style.rating">
                        <ScoreEditor :value="data.score" @update:value="setScore" :exported="data.originScore === null"/>
                        <FavoriteEditor :value="data.favorite" @update:value="setFavorite"/>
                    </div>
                    <FormEditKit :value="data.description" :set-value="setDescription">
                        <template #default="{ value }">
                            <DescriptionDisplay :value="value" :exported="!data.originDescription" new-skin/>
                        </template>
                        <template #edit="{ value, setValue, save }">
                            <DescriptionEditor :value="value" @update:value="setValue" enter-to-save @enter="save"/>
                        </template>
                    </FormEditKit>
                </section>
                <section :class="$style.card">
                    <FileInfoDisplay v-if="scene !== 'CollectionDetail'" :extension="data.extension" :play-type="data.playType" :file-size="data.size" :resolution-height="data.resolutionHeight" :resolution-width="data.resolutionWidth" :video-duration="data.videoDuration"/>
                    <FormEditKit :class="scene !== 'CollectionDetail' ? $style['time-block'] : undefined" :value="{partitionTime: data.partitionTime, orderTime: data.orderTime}" :set-value="setTime">
                        <template #default="{ value }">
                            <PartitionTimeDisplay :partition-time="value.partitionTime" :order-time="value.orderTime" :create-time="data.createTime" :update-time="data.updateTime"/>
                        </template>
                        <template #edit="{ value, setValue, save }">
                            <label><Icon class="mr-2" icon="clock"/><b>时间分区</b></label>
                            <DateEditor auto-focus :value="value.partitionTime" @update:value="setValue({partitionTime: $event, orderTime: value.orderTime})" @enter="save"/>
                            <label><Icon class="mr-2" icon="business-time"/><b>排序时间</b></label>
                            <DateTimeEditor auto-focus :value="value.orderTime" @update:value="setValue({partitionTime: value.partitionTime, orderTime: $event})" @enter="save"/>
                        </template>
                    </FormEditKit>
                </section>
            </div>
            <div :class="$style['right-column']">
                <div v-if="data.type === 'IMAGE' || anyRelatedItems" :class="$style.item">
                    <section v-if="data.type === 'IMAGE'" :class="$style.card">
                        <div v-if="data.source === null" :class="$style.source">
                            <FormEditKit :class="$style['source-main']" :value="null" :set-value="setSourceDataPath">
                                <template #default="{ value }">
                                    <SourceInfo :source="value"/>
                                </template>
                                <template #edit="{ value, setValue, save }">
                                    <SourceIdentityEditor :source="value" @update:source="setValue" @enter="save"/>
                                </template>
                            </FormEditKit>
                            <span :class="$style.chevron"><Icon icon="angle-right"/></span>
                        </div>
                        <div v-else :class="[$style.source, $style.clickable]" @click="$emit('setTab', 'source')">
                            <SourceInfo :class="$style['source-main']" :source="data.source"/>
                            <a :class="$style.chevron"><Icon icon="angle-right"/></a>
                        </div>
                    </section>
                    <section v-if="anyRelatedItems" :class="$style.card">
                        <div :class="[$style['related-title'], $style.clickable]" @click="$emit('setTab', 'related')">
                            关联项
                            <a :class="$style.chevron"><Icon icon="angle-right"/></a>
                        </div>
                        <template v-if="data.parent && scene !== 'CollectionPane'">
                            <Block :class="$style['parent-item']" @click="openCollection?.(data.parent.id)" @contextmenu="collectionPopupMenu.popup(data.parent.id)">
                                <img :src="assetsUrl(data.parent.filePath.sample)" :alt="`collection ${data.parent.id}`" draggable="false"/>
                                <NumBadge fixed="right-top" :num="data.parent.childrenCount"/>
                                <div :class="$style.info"><Icon icon="id-card"/><b class="ml-1 selectable">{{data.parent.id}}</b></div>
                            </Block>
                        </template>
                        <div v-if="data.children?.length && scene !== 'CollectionDetail'" :class="$style['children-items']" @click="openCollection?.(data.id)" @contextmenu="collectionPopupMenu.popup(data.id)">
                            <Block v-for="item in data.children" :key="item.id">
                                <img :src="assetsUrl(item.filePath.sample)" :alt="`child item ${item.id}`"  draggable="false"/>
                            </Block>
                            <div v-if="data.childrenCount !== null && data.children.length < data.childrenCount" class="secondary-text has-text-centered">等{{data.childrenCount}}项</div>
                        </div>
                        <template v-if="data.books.length">
                            <p v-for="book in data.books" :key="book.id" :class="[$style['related-row'], $style.clickable]" @click="openBook?.(book)" @contextmenu="bookPopupMenu.popup(book)">
                                <Icon icon="clone"/>
                                《{{book.title}}》
                            </p>
                        </template>
                        <template v-if="data.folders.length">
                            <p v-for="folder in data.folders" :key="folder.id" :class="[$style['related-row'], $style.clickable]" @click="openFolder?.(folder)" @contextmenu="folderPopupMenu.popup(folder)">
                                <Icon icon="folder"/>
                                {{folder.address.join("/")}}
                            </p>
                        </template>
                        <p v-if="data.associateCount > 0" :class="[$style['related-row'], $style.clickable]" @click="openAssociate">
                            <Icon icon="eye"/>
                            <b>{{data.associateCount}}</b> 关联组项
                        </p>
                    </section>
                </div>
                <div v-if="!anyRelatedItems" :class="$style.item">
                    <section :class="$style.card">
                        <FormEditKit v-if="data.tagme.length" :class="$style.tagme" :value="data.tagme" :set-value="setTagme">
                            <template #default="{ value }">
                                <TagmeInfo :value="value"/>
                            </template>
                            <template #edit="{ value, setValue }">
                                <TagmeEditor :value="value" @update:value="setValue"/>
                            </template>
                        </FormEditKit>
                        <MetaTagListDisplay :topics="data.topics" :authors="data.authors" :tags="data.tags" :category="data.type === 'COLLECTION' ? 'related' : 'self'" :self-is="data.type" @edit="openMetaTagEditor"/>
                    </section>
                    <section v-if="data.type === 'COLLECTION' || (data.parent !== null && scene !== 'CollectionPane')" :class="$style.card">
                        <MetaTagListDisplay :topics="data.topics" :authors="data.authors" :tags="data.tags" :category="data.type === 'COLLECTION' ? 'self' : 'related'" :self-is="data.type" @edit="openMetaTagEditor"/>
                    </section>
                </div>
            </div>
            <div v-if="anyRelatedItems" :class="$style.item">
                <section :class="$style.card">
                    <FormEditKit v-if="data.tagme.length" :class="$style.tagme" :value="data.tagme" :set-value="setTagme">
                        <template #default="{ value }">
                            <TagmeInfo :value="value"/>
                        </template>
                        <template #edit="{ value, setValue }">
                            <TagmeEditor :value="value" @update:value="setValue"/>
                        </template>
                    </FormEditKit>
                    <MetaTagListDisplay :topics="data.topics" :authors="data.authors" :tags="data.tags" :category="data.type === 'COLLECTION' ? 'related' : 'self'" :self-is="data.type" @edit="openMetaTagEditor"/>
                </section>
                <section v-if="data.type === 'COLLECTION' || (data.parent !== null && scene !== 'CollectionPane')" :class="$style.card">
                    <MetaTagListDisplay :topics="data.topics" :authors="data.authors" :tags="data.tags" :category="data.type === 'COLLECTION' ? 'self' : 'related'" :self-is="data.type" @edit="openMetaTagEditor"/>
                </section>
            </div>
        </div>
    </div>
    <p v-else-if="!loading" :class="$style.empty">该内容已被删除</p>
</template>

<style module lang="sass">
@use "@/styles/base/size"
@use "@/styles/base/color"

.pane
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    padding: size.$spacing-2 0 size.$spacing-4
    container-type: inline-size
    container-name: side-pane

.header
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-2
    min-width: 0
    padding: 0 size.$spacing-1

.count
    display: inline-flex
    align-items: center
    gap: 0.35em
    flex: 0 0 auto
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.container
    display: flex
    flex-direction: column
    gap: size.$spacing-3

    @container side-pane (min-width: 500px)
        display: grid
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)
        align-items: start

        .right-column
            grid-column: 2
            grid-row: 1

.item
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    min-width: 0

.right-column
    display: flex
    flex-direction: column
    gap: size.$spacing-3
    min-width: 0

.card
    min-width: 0
    padding: size.$spacing-3
    background-color: var(--color-block)
    border-radius: size.$radius-size-very-large

.rating
    display: flex
    align-items: center
    justify-content: space-between
    margin-bottom: size.$spacing-2

.time-block
    display: block
    margin-top: size.$spacing-2

.source
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-2
    min-width: 0

.source-main
    flex: 1 1 auto
    min-width: 0
    overflow: hidden
    text-overflow: ellipsis

    > p
        overflow: hidden
        text-overflow: ellipsis

.chevron
    flex: 0 0 auto
    color: var(--color-text-secondary)

.clickable
    cursor: pointer

.related-title
    display: flex
    align-items: center
    justify-content: space-between
    margin-bottom: size.$spacing-2
    font-weight: 650

.related-row
    display: flex
    align-items: center
    gap: size.$spacing-2
    margin: size.$spacing-1 0 0
    overflow: hidden
    text-overflow: ellipsis
    white-space: nowrap

.tagme
    display: block
    margin-bottom: size.$spacing-2

.parent-item
    position: relative
    width: 100%
    aspect-ratio: 3
    max-height: 100px
    overflow: hidden
    margin-top: size.$spacing-1
    cursor: pointer
    > .info
        position: absolute
        bottom: 0
        left: 0
        right: 0
        padding: size.$spacing-1 size.$spacing-2
        color: color.$light-mode-text-inverted-color
        text-shadow: 1px 1px 2px rgba(0, 0, 0, 50%)
        &::-webkit-scrollbar
            display: none

    > img
        width: 100%
        height: 100%
        object-fit: cover
        border-radius: size.$radius-size-large

.children-items
    display: flex
    width: 100%
    aspect-ratio: 3
    max-height: 100px
    overflow-x: auto
    overflow-y: hidden
    gap: size.$spacing-1
    margin-top: size.$spacing-1
    cursor: pointer
    &::-webkit-scrollbar
        display: none

    img
        aspect-ratio: 4/5
        height: 100%
        flex-shrink: 0
        border-radius: size.$radius-size-large
        object-fit: cover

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
