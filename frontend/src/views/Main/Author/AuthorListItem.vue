<script setup lang="ts">
import { computed } from "vue"
import { Block, Icon, Tag } from "@/components/universal"
import { Author } from "@/functions/http-client/api/author"
import { AUTHOR_TYPE_ICONS } from "@/constants/entity"
import { useAssets } from "@/functions/app"
import { useDraggable } from "@/modules/drag"
import { useListThumbnail } from "@/services/main/author"
import { useMouseHover } from "@/utils/sensors"

const props = defineProps<{
    item: Author
}>()

const emit = defineEmits<{
    (e: "click"): void
    (e: "click:illusts", item: Author): void
    (e: "update:favorite", favorite: boolean): void
}>()

const { assetsUrl } = useAssets()

const { thumbnailFiles } = useListThumbnail(computed(() => props.item.id))

const otherNameText = computed(() => {
    if(props.item.otherNames.length > 0) {
        const origin = props.item.otherNames.join(" / ")
        if(origin.length >= 64) {
            return origin.substring(0, 64) + "..."
        }
        return origin
    }
    return ""
})

const actualKeywords = computed(() => {
    const max = 8
    const keywordsSize = props.item.keywords.length
    if(keywordsSize <= max) {
        return {
            keywords: props.item.keywords,
            more: false
        }
    }else{
        return {
            keywords: props.item.keywords.slice(0, max),
            more: true
        }
    }
})

const dragEvents = useDraggable("author", () => ({
    id: props.item.id,
    name: props.item.name,
    type: props.item.type,
    color: props.item.color
}))

const { hover, ...hoverEvents } = useMouseHover()

const openDetail = () => emit("click")
const openIllusts = () => emit("click:illusts", props.item)
const toggleFavorite = () => emit("update:favorite", !props.item.favorite)

</script>

<template>
    <div :class="$style.item" v-bind="hoverEvents">
        <Block :class="[$style.card, hover ? $style.hover : null]" @click="openDetail">
            <div :class="$style.header">
                <div :class="$style.identity">
                    <span :class="[$style['type-icon'], item.color ? `has-text-${item.color}` : null]">
                        <Icon :icon="AUTHOR_TYPE_ICONS[item.type]"/>
                    </span>
                    <div :class="[$style.names, otherNameText ? null : $style['names-solo']]">
                        <div :class="[$style.name, item.color ? `has-text-${item.color}` : null]" draggable="true" v-bind="dragEvents">{{item.name}}</div>
                        <div v-if="otherNameText" :class="$style.aliases">{{otherNameText}}</div>
                    </div>
                </div>
                <button type="button" :class="[$style.favorite, item.favorite ? $style['is-favorite'] : null, !item.favorite && !hover ? $style['is-idle'] : null]" :title="item.favorite ? '取消收藏' : '收藏'" @click.stop="toggleFavorite">
                    <Icon icon="heart"/>
                </button>
            </div>

            <div :class="$style.keywords">
                <Tag v-for="keyword in actualKeywords.keywords" :key="keyword" color="secondary">{{keyword}}</Tag>
                <span v-if="actualKeywords.more" :class="$style.more">...</span>
            </div>

            <div :class="$style.footer">
                <div :class="$style.meta">
                    <span v-if="item.score !== null" :class="$style.score">{{item.score}}<Icon icon="star"/></span>
                    <span v-if="item.count > 0" :class="$style.count">{{item.count}}项</span>
                </div>
                <div :class="$style.gallery">
                    <img v-for="file in thumbnailFiles" :key="file" :class="$style.thumb" :src="assetsUrl(file)" alt="" @click.stop="openIllusts"/>
                </div>
            </div>
        </Block>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.item
    height: 220px
    padding: size.$spacing-1
    box-sizing: border-box

.card
    height: 100%
    display: flex
    flex-direction: column
    padding: size.$spacing-3
    cursor: pointer
    transition: background-color size.$duration-fast size.$ease-std

    &.hover
        background-color: color-mix(in srgb, var(--color-text) 4%, var(--color-grouped))

.header
    display: flex
    align-items: flex-start
    gap: size.$spacing-2
    min-width: 0

.identity
    flex: 1 1 auto
    min-width: 0
    display: flex
    align-items: flex-start
    gap: size.$spacing-2

.type-icon
    flex: 0 0 auto
    width: 28px
    height: 28px
    display: inline-flex
    align-items: center
    justify-content: center
    border-radius: size.$radius-size-std
    background-color: var(--color-fill-hover)
    color: var(--color-text-secondary)

.names
    min-width: 0
    flex: 1 1 auto

.names-solo
    min-height: 28px
    display: flex
    align-items: center

.name
    font-size: size.$font-size-h4
    font-weight: 650
    line-height: 1.25
    white-space: nowrap
    overflow: hidden
    text-overflow: ellipsis

.aliases
    margin-top: 1px
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    line-height: 1.3
    white-space: nowrap
    overflow: hidden
    text-overflow: ellipsis

.favorite
    flex: 0 0 auto
    width: 28px
    height: 28px
    border-radius: size.$radius-size-round
    color: var(--color-text-secondary)

    &.is-favorite
        color: var(--color-danger)
        background-color: color-mix(in srgb, var(--color-danger) 12%, transparent)

    &.is-idle
        opacity: 0

.keywords
    display: flex
    flex-wrap: wrap
    align-items: center
    gap: size.$spacing-1
    min-height: 24px
    max-height: 24px
    margin-top: size.$spacing-2
    overflow: hidden

.more
    color: var(--color-text-secondary)
    font-weight: 650

.footer
    margin-top: auto
    padding-top: size.$spacing-2

.meta
    display: flex
    align-items: center
    gap: size.$spacing-3
    min-height: 18px
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.score
    display: inline-flex
    align-items: center
    gap: 0.25em

.count
    margin-left: auto

.gallery
    display: flex
    gap: size.$spacing-1
    margin-top: size.$spacing-2
    height: 72px
    box-sizing: content-box

.thumb
    flex: 0 0 calc((100% - #{size.$spacing-1} * 4) / 5)
    width: calc((100% - #{size.$spacing-1} * 4) / 5)
    height: 72px
    border-radius: size.$radius-size-std
    object-fit: cover
    object-position: center
    background-color: var(--color-fill-hover)
    box-sizing: border-box
</style>
