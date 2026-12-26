<script setup lang="ts">
import { computed } from "vue"
import { BrowserTeleport } from "@/components/logical"
import { Block, Button, Icon, LazyImg } from "@/components/universal"
import { BookCard } from "@/components-business/element"
import { useAssets } from "@/functions/app"
import { useHomepageContext, useHomepageState } from "@/services/main/homepage"
import { useNavigationRecords } from "@/services/base/side-nav-records"
import { useFetchReactive } from "@/functions/fetch"
import { useTabRoute } from "@/modules/browser"
import { windowManager } from "@/modules/window"
import { AUTHOR_TYPE_ICONS, TOPIC_TYPE_ICONS } from "@/constants/entity"

const { assetsUrl } = useAssets()
const router = useTabRoute()
const navigationRecords = useNavigationRecords()
const { data: homepageState } = useHomepageState()

const {
    loading, data, hasNext, next, reset, scroll, scrollRef,
    openImport, openBook,
    openIllustOfPartition,
    openAuthorOrTopic, openIllustOfAuthorOrTopic
} = useHomepageContext()

const { data: pins } = useFetchReactive({
    get: client => client.folder.pin.list,
    eventFilter: "entity/folder/pin/changed"
})

interface Shortcut {
    key: string
    label: string
    routeName: string
    path: unknown
    icon?: string
}

const recordsOf = (routeName: string) => navigationRecords.records[routeName] ?? []

const toShortcuts = (routeName: string): Shortcut[] =>
    recordsOf(routeName).map(record => ({
        key: `${routeName}-${record.id}`,
        label: record.label,
        routeName,
        path: record.path,
        icon: record.icon,
    }))

const browseEntries = computed(() => [
    {routeName: "Illust", label: "图库", icon: "search", shortcuts: [] as Shortcut[]},
    {routeName: "Partition", label: "分区", icon: "calendar-alt", shortcuts: toShortcuts("PartitionDetail")},
    {routeName: "Book", label: "画集", icon: "clone", shortcuts: toShortcuts("BookDetail")},
])

const recentAuthors = computed(() => toShortcuts("AuthorDetail"))
const recentTopics = computed(() => toShortcuts("TopicDetail"))

const metaEntries = computed(() => [
    {routeName: "Author", label: "作者", icon: "user-tag", shortcuts: recentAuthors.value},
    {routeName: "Topic", label: "主题", icon: "hashtag", shortcuts: recentTopics.value},
    {routeName: "Tag", label: "标签", icon: "tag", shortcuts: [] as Shortcut[]},
    {routeName: "SourceData", label: "来源数据", icon: "file-invoice", shortcuts: [] as Shortcut[]},
])

const toolEntries = [
    {routeName: "Import", label: "导入", icon: "plus-square"},
    {routeName: "FindSimilar", label: "相似项", icon: "grin-squint"},
    {routeName: "Trash", label: "已删除", icon: "trash-can"},
] as const

const pinnedIds = computed(() => new Set((pins.value ?? []).map(pin => pin.id.toString())))

const pinnedFolders = computed(() => (pins.value ?? []).map(pin => ({
    key: `pin-${pin.id}`,
    label: pin.address.join("/"),
    path: pin.id,
})))

const recentFolders = computed(() => recordsOf("FolderDetail")
    .filter(record => !pinnedIds.value.has(record.id) && !pinnedIds.value.has(String(record.path)))
    .map(record => ({
        key: `folder-${record.id}`,
        label: record.label,
        routeName: "FolderDetail",
        path: record.path,
    })))

const today = computed(() => homepageState.value?.today)

const importBadge = computed(() => {
    const count = homepageState.value?.importImageCount ?? 0
    const errors = homepageState.value?.importImageErrorCount ?? 0
    if(errors > 0) return {count: errors, danger: true}
    if(count > 0) return {count, danger: false}
    return null
})

const similarBadge = computed(() => homepageState.value?.findSimilarCount || null)

const toolBadge = (routeName: string) => {
    if(routeName === "Import") return importBadge.value
    if(routeName === "FindSimilar" && similarBadge.value) return {count: similarBadge.value, danger: false}
    return null
}

const openRoute = (routeName: string, path?: unknown) => {
    router.routePush(path !== undefined ? {routeName, path} : {routeName})
}
</script>

<template>
    <BrowserTeleport to="top-bar">
        <Button class="flex-item no-grow-shrink" icon="rotate" square @click="reset"/>
    </BrowserTeleport>
    <div ref="scrollRef" :class="$style.root" @scroll="scroll">
        <section :class="$style.launcher">
            <div :class="[$style.group, $style.browse]">
                <h2 :class="$style['group-title']">浏览</h2>
                <div :class="$style['browse-row']">
                    <div v-for="entry in browseEntries" :key="entry.routeName" :class="$style.dest">
                        <div :class="$style['dest-head']">
                            <button :class="$style['dest-open']" @click="openRoute(entry.routeName)">
                                <span :class="$style['dest-icon']"><Icon :icon="entry.icon"/></span>
                                <span :class="$style['dest-label']">{{ entry.label }}</span>
                            </button>
                            <button v-if="entry.routeName === 'Partition' && today" :class="$style['today-btn']" data-home-today @click="openRoute('PartitionDetail', today)">今天</button>
                        </div>
                        <div v-if="entry.shortcuts.length" :class="[$style['dest-recents'], entry.routeName === 'Partition' ? $style['partition-recents'] : null]">
                            <button v-for="item in entry.shortcuts" :key="item.key" :class="$style['recent-link']" @click="openRoute(item.routeName, item.path)">
                                <Icon v-if="item.icon" :icon="item.icon"/>
                                <span>{{ item.label }}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div :class="[$style.group, $style.folder]">
                <h2 :class="$style['group-title']">目录</h2>
                <div :class="$style['folder-shelf']">
                    <button :class="[$style['folder-item'], $style['folder-all']]" @click="openRoute('Folder')">
                        <Icon icon="archive"/>
                        <span>所有目录</span>
                    </button>
                    <button v-for="item in pinnedFolders" :key="item.key" :class="[$style['folder-item'], $style.pinned]" @click="openRoute('FolderDetail', item.path)">
                        <Icon icon="thumbtack"/>
                        <span>{{ item.label }}</span>
                    </button>
                    <button v-for="item in recentFolders" :key="item.key" :class="$style['folder-item']" @click="openRoute(item.routeName, item.path)">
                        <Icon icon="folder"/>
                        <span>{{ item.label }}</span>
                    </button>
                    <p v-if="!pinnedFolders.length && !recentFolders.length" :class="$style['folder-empty']">固定或打开过的目录会出现在这里</p>
                </div>
            </div>

            <div :class="[$style.group, $style.meta]">
                <h2 :class="$style['group-title']">元数据</h2>
                <div :class="$style['meta-grid']">
                    <div v-for="entry in metaEntries" :key="entry.routeName" :class="$style['meta-card']">
                        <button :class="$style['meta-open']" @click="openRoute(entry.routeName)">
                            <span :class="$style['meta-icon']"><Icon :icon="entry.icon"/></span>
                            <span>{{ entry.label }}</span>
                        </button>
                        <div v-if="entry.shortcuts.length" :class="$style['dest-recents']">
                            <button v-for="item in entry.shortcuts" :key="item.key" :class="$style['recent-link']" @click="openRoute(item.routeName, item.path)">
                                <Icon v-if="item.icon" :icon="item.icon"/>
                                <span>{{ item.label }}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div :class="[$style.group, $style.tools]">
                <h2 :class="$style['group-title']">工具箱</h2>
                <div :class="$style['tool-shelf']">
                    <button v-for="entry in toolEntries" :key="entry.routeName" :class="$style['tool-item']" @click="openRoute(entry.routeName)">
                        <Icon :icon="entry.icon"/>
                        <span :class="$style['tool-label']">{{ entry.label }}</span>
                        <span v-if="toolBadge(entry.routeName)" :class="{[$style.badge]: true, [$style.danger]: toolBadge(entry.routeName)!.danger}">
                            {{ toolBadge(entry.routeName)!.count }}
                        </span>
                    </button>
                </div>
            </div>
        </section>

        <div v-if="loading && data.length === 0" class="has-text-centered p-4">
            <Icon icon="circle-notch" size="2x" spin/>
        </div>
        <template v-else-if="data.length > 0 && data[0].illusts.length > 0">
            <template v-for="record in data">
                <div :class="$style['sampled-illusts']">
                    <LazyImg v-for="i in record.illusts" :key="i.id" :class="$style.image" :src="assetsUrl(i.filePath.thumbnail)" alt="" @click="openIllustOfPartition(i.partitionTime, i.id)"/>
                </div>
                <div v-if="record.extraType === 'AUTHOR'" :class="$style.extras">
                    <Block v-for="i in record.extras.slice(0, 5)" :key="i.id" :class="$style['block-card']">
                        <div :class="[$style['title-area'], `has-text-${i.color}`]" @click="openAuthorOrTopic('AUTHOR', i.name)">
                            <Icon class="mr-1" :icon="AUTHOR_TYPE_ICONS[i.type]"/>{{ i.name }}
                        </div>
                        <div :class="$style['example-area']">
                            <LazyImg v-for="j in i.images" :class="$style.example" :src="assetsUrl(j.filePath.thumbnail)" alt="" @click="openIllustOfAuthorOrTopic('AUTHOR', i.name, j.id)"/>
                            <template v-if="i.images.length < 3">
                                <div v-for="() in (3 - i.images.length)" :class="$style['empty-example']"/>
                            </template>
                        </div>
                    </Block>
                </div>
                <div v-else-if="record.extraType === 'TOPIC'" :class="$style.extras">
                    <Block v-for="i in record.extras.slice(0, 5)" :key="i.id" :class="$style['block-card']">
                        <div :class="[$style['title-area'], `has-text-${i.color}`]" @click="openAuthorOrTopic('TOPIC', i.name)">
                            <Icon class="mr-1" :icon="TOPIC_TYPE_ICONS[i.type]"/>{{ i.name }}
                        </div>
                        <div :class="$style['example-area']">
                            <LazyImg v-for="j in i.images" :class="$style.example" :src="assetsUrl(j.filePath.thumbnail)" alt="" @click="openIllustOfAuthorOrTopic('TOPIC', i.name, j.id)"/>
                            <template v-if="i.images.length < 3">
                                <div v-for="() in (3 - i.images.length)" :class="$style['empty-example']"/>
                            </template>
                        </div>
                    </Block>
                </div>
                <div v-else :class="$style.books">
                    <BookCard v-for="b in record.extras" :key="b.id" :class="$style.book" :item="b" @click="openBook(b.id)"/>
                </div>
            </template>
            <div v-if="loading" class="has-text-centered p-2 w-100"><Icon icon="circle-notch" size="2x" spin/></div>
            <Button v-else-if="hasNext" class="w-100" @click="next">查看更多…</Button>
        </template>
        <div v-else class="has-text-centered pb-6 pt-4">
            <p class="pl-4 mb-4 is-font-size-large">现在没有任何内容…</p>
            <p class="mb-1"><a @click="openImport"><Icon icon="plus-square"/>导入文件</a></p>
            <p><a @click="windowManager.openGuide"><Icon icon="circle-question-regular"/>查看向导</a></p>
        </div>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"
@use "@/styles/base/color"

.root
    width: 100%
    height: 100%
    overflow-y: auto
    box-sizing: border-box
    padding: size.$spacing-4 size.$spacing-5 size.$spacing-5

    --illust-column-num: 8
    --extra-column-num: 5
    --book-column-num: 9
    @container tab (max-width: 1400px)
        --illust-column-num: 6
    @container tab (max-width: 840px)
        --illust-column-num: 4
        --extra-column-num: 3
        --book-column-num: 3

.launcher
    display: grid
    grid-template-columns: minmax(0, 1fr) minmax(240px, 300px)
    grid-template-areas: "browse folder" "meta tools"
    gap: size.$spacing-5
    margin-bottom: size.$spacing-5
    padding-bottom: size.$spacing-5
    border-bottom: solid 1px color.$light-mode-border-color
    @media (prefers-color-scheme: dark)
        border-bottom-color: color.$dark-mode-border-color
    @container tab (max-width: 920px)
        grid-template-columns: 1fr
        grid-template-areas: "browse" "folder" "meta" "tools"

.browse
    grid-area: browse

.folder
    grid-area: folder

.meta
    grid-area: meta

.tools
    grid-area: tools

.group
    min-width: 0

.group-title
    margin: 0 0 size.$spacing-2
    color: color.$light-mode-secondary-text-color
    font-size: size.$font-size-small
    font-weight: 600
    letter-spacing: 0.04em
    @media (prefers-color-scheme: dark)
        color: color.$dark-mode-secondary-text-color

.browse-row
    display: grid
    grid-template-columns: repeat(3, minmax(0, 1fr))
    gap: size.$spacing-3
    @container tab (max-width: 720px)
        grid-template-columns: 1fr

.dest
    display: flex
    flex-direction: column
    min-width: 0
    background: color.$light-mode-block-color
    border: solid 1px color.$light-mode-border-color
    border-radius: size.$radius-size-large
    overflow: hidden
    @media (prefers-color-scheme: dark)
        background: color.$dark-mode-block-color
        border-color: color.$dark-mode-border-color

.dest-head
    display: flex
    align-items: center
    flex: 1 1 auto
    min-width: 0
    &:hover:not(:has([data-home-today]:hover))
        background: rgba(20, 104, 204, 0.06)
    @media (prefers-color-scheme: dark)
        &:hover:not(:has([data-home-today]:hover))
            background: rgba(68, 159, 206, 0.1)

.dest-open
    display: flex
    align-items: center
    justify-content: flex-start
    gap: size.$spacing-3
    flex: 1 1 auto
    min-width: 0
    min-height: 56px
    padding: size.$spacing-3 size.$spacing-4
    border: none
    background: transparent
    color: inherit
    text-align: left
    cursor: pointer
    box-sizing: border-box

.dest-icon
    display: inline-flex
    align-items: center
    justify-content: center
    width: 32px
    height: 32px
    border-radius: size.$radius-size-large
    color: color.$blue
    background: rgba(20, 104, 204, 0.1)
    flex: 0 0 auto
    @media (prefers-color-scheme: dark)
        color: color.$blue-inverted
        background: rgba(68, 159, 206, 0.16)

.dest-label
    flex: 1 1 auto
    font-size: size.$font-size-large
    font-weight: 600

.today-btn
    flex: 0 0 auto
    height: size.$element-height-small
    margin-right: size.$spacing-3
    padding: 0 size.$spacing-3
    border: none
    border-radius: size.$radius-size-std
    background: transparent
    color: inherit
    font-size: size.$font-size-std
    cursor: pointer
    &:hover
        background: rgba(20, 104, 204, 0.12)
    @media (prefers-color-scheme: dark)
        &:hover
            background: rgba(68, 159, 206, 0.18)

.dest-recents
    display: flex
    flex-wrap: wrap
    gap: size.$spacing-1
    max-height: 76px
    overflow-y: auto
    padding: size.$spacing-2 size.$spacing-3 size.$spacing-3
    border-top: solid 1px color.$light-mode-border-color
    @media (prefers-color-scheme: dark)
        border-top-color: color.$dark-mode-border-color

.partition-recents
    display: grid
    grid-template-columns: repeat(auto-fill, minmax(148px, 1fr))
    align-content: start

.partition-recents .recent-link
    width: 100%
    min-width: 0

.recent-link
    display: inline-flex
    align-items: center
    gap: size.$spacing-1
    max-width: 100%
    min-height: size.$element-height-small
    padding: 0 size.$spacing-2
    border: none
    border-radius: size.$radius-size-std
    background: transparent
    color: inherit
    font-size: size.$font-size-std
    text-align: left
    cursor: pointer
    > span
        overflow: hidden
        text-overflow: ellipsis
        white-space: nowrap
    &:hover
        background: rgba(20, 104, 204, 0.08)
    @media (prefers-color-scheme: dark)
        &:hover
            background: rgba(68, 159, 206, 0.14)

.meta-grid
    display: grid
    grid-template-columns: repeat(2, minmax(0, 1fr))
    gap: size.$spacing-2
    @container tab (max-width: 720px)
        grid-template-columns: 1fr

.meta-card
    display: flex
    flex-direction: column
    min-width: 0
    background: color.$light-mode-block-color
    border: solid 1px color.$light-mode-border-color
    border-radius: size.$radius-size-large
    overflow: hidden
    @media (prefers-color-scheme: dark)
        background: color.$dark-mode-block-color
        border-color: color.$dark-mode-border-color

.meta-open
    display: flex
    align-items: center
    justify-content: flex-start
    gap: size.$spacing-2
    width: 100%
    min-height: 48px
    padding: size.$spacing-2 size.$spacing-3
    border: none
    background: transparent
    color: inherit
    text-align: left
    cursor: pointer
    box-sizing: border-box
    &:hover
        background: rgba(20, 104, 204, 0.06)
    @media (prefers-color-scheme: dark)
        &:hover
            background: rgba(68, 159, 206, 0.1)

.meta-icon
    display: inline-flex
    align-items: center
    justify-content: center
    width: 28px
    height: 28px
    border-radius: size.$radius-size-large
    color: color.$blue
    background: rgba(20, 104, 204, 0.1)
    flex: 0 0 auto
    @media (prefers-color-scheme: dark)
        color: color.$blue-inverted
        background: rgba(68, 159, 206, 0.16)

.folder-shelf,
.tool-shelf
    display: flex
    flex-direction: column
    gap: 2px
    padding: size.$spacing-1
    background: color.$light-mode-block-color
    border: solid 1px color.$light-mode-border-color
    border-radius: size.$radius-size-large
    @media (prefers-color-scheme: dark)
        background: color.$dark-mode-block-color
        border-color: color.$dark-mode-border-color

.folder-shelf
    max-height: 168px
    overflow-y: auto

.folder-item,
.tool-item
    display: flex
    align-items: center
    justify-content: flex-start
    gap: size.$spacing-2
    width: 100%
    min-height: 34px
    padding: size.$spacing-2 size.$spacing-3
    border: none
    border-radius: size.$radius-size-std
    background: transparent
    color: inherit
    text-align: left
    cursor: pointer
    box-sizing: border-box
    > span
        overflow: hidden
        text-overflow: ellipsis
        white-space: nowrap
    &:hover
        background: rgba(20, 104, 204, 0.07)
    @media (prefers-color-scheme: dark)
        &:hover
            background: rgba(68, 159, 206, 0.12)

.folder-all
    position: sticky
    top: 0
    z-index: 1
    background: color.$light-mode-block-color
    font-weight: 600
    @media (prefers-color-scheme: dark)
        background: color.$dark-mode-block-color

.folder-item.pinned
    color: color.$blue
    @media (prefers-color-scheme: dark)
        color: color.$blue-inverted

.folder-empty
    margin: 0
    padding: size.$spacing-3
    color: color.$light-mode-secondary-text-color
    font-size: size.$font-size-small
    @media (prefers-color-scheme: dark)
        color: color.$dark-mode-secondary-text-color

.tool-label
    flex: 1 1 auto

.badge
    min-width: 18px
    padding: 0 6px
    border-radius: 9px
    background: color.$blue
    color: white
    font-size: size.$font-size-tiny
    line-height: 18px
    text-align: center
    &.danger
        background: color.$red

.sampled-illusts
    $column-num: var(--illust-column-num)
    $gap: size.$spacing-1
    display: flex
    flex-wrap: wrap
    gap: $gap
    margin-bottom: size.$spacing-1
    > img
        width: calc((100% - ($column-num - 1) * $gap) / $column-num)
        aspect-ratio: 1 / 1
        object-fit: cover
        object-position: center
        cursor: pointer
        border-radius: size.$radius-size-std

.extras
    $column-num: var(--extra-column-num)
    $example-num: 3
    $gap: size.$spacing-1
    display: flex
    flex-wrap: wrap
    gap: $gap
    margin-bottom: size.$spacing-3
    > .block-card
        flex-shrink: 0
        width: calc((100% - ($column-num - 1) * $gap) / $column-num)
        padding: size.$spacing-1 size.$spacing-2 size.$spacing-5 size.$spacing-2
        > .title-area
            height: size.$element-height-small
            line-height: size.$element-height-tiny
            align-items: baseline
            white-space: nowrap
            overflow: hidden
            text-overflow: ellipsis
            cursor: pointer
        > .example-area
            display: flex
            gap: $gap
            > .example
                width: calc((100% - $gap * ($example-num - 1)) / $example-num)
                aspect-ratio: 1 / 1
                border-radius: 2px
                box-sizing: border-box
                object-fit: cover
                object-position: center
                cursor: pointer
            > .empty-example
                width: calc(100% - $gap * 2 / 3)
                aspect-ratio: 1 / 1
                border: dashed 1px darkgrey
                border-radius: 2px
                box-sizing: border-box

.books
    $column-num: var(--book-column-num)
    $gap: size.$spacing-3
    display: flex
    flex-wrap: wrap
    gap: $gap
    margin-bottom: size.$spacing-3
    > .book
        flex-shrink: 0
        position: relative
        width: calc((100% - ($column-num - 1) * $gap) / $column-num)
        aspect-ratio: 3 / 4
        margin: 0
</style>
