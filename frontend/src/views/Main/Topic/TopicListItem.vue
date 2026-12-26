<script setup lang="ts">
import { computed } from "vue"
import { Block, Icon, Tag } from "@/components/universal"
import { TOPIC_TYPE_ICONS } from "@/constants/entity"
import { Topic } from "@/functions/http-client/api/topic"
import { useDraggable } from "@/modules/drag"
import { useMouseHover } from "@/utils/sensors"

const props = defineProps<{
    item: Topic
}>()

const emit = defineEmits<{
    (e: "click"): void
    (e: "update:favorite", favorite: boolean): void
}>()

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
    const max = 6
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

const dragEvents = useDraggable("topic", () => ({
    id: props.item.id,
    name: props.item.name,
    type: props.item.type,
    color: props.item.color
}))

const { hover, ...hoverEvents } = useMouseHover()

const openDetail = () => emit("click")
const toggleFavorite = () => emit("update:favorite", !props.item.favorite)

</script>

<template>
    <div :class="$style.item" v-bind="hoverEvents">
        <Block :class="[$style.row, hover ? $style.hover : null]" @click="openDetail">
            <div :class="$style.identity">
                <span :class="[$style['type-icon'], item.color ? `has-text-${item.color}` : null]">
                    <Icon :icon="TOPIC_TYPE_ICONS[item.type]"/>
                </span>
                <div :class="$style.names">
                    <span :class="[$style.name, item.color ? `has-text-${item.color}` : null]" draggable="true" v-bind="dragEvents">{{item.name}}</span>
                    <span v-if="otherNameText" :class="$style.aliases">{{otherNameText}}</span>
                </div>
            </div>

            <div :class="$style.parent">
                <template v-if="item.parentRoot !== null">
                    <Icon :icon="TOPIC_TYPE_ICONS[item.parentRoot.type]"/>
                    <span>{{item.parentRoot.name}}</span>
                </template>
            </div>

            <button type="button" :class="[$style.favorite, item.favorite ? $style['is-favorite'] : null, !item.favorite && !hover ? $style['is-idle'] : null]" :title="item.favorite ? '取消收藏' : '收藏'" @click.stop="toggleFavorite">
                <Icon icon="heart"/>
            </button>

            <div :class="$style.score">
                <template v-if="item.score !== null">{{item.score}}<Icon icon="star"/></template>
            </div>

            <div :class="$style.count">{{item.count ? `${item.count}项` : ""}}</div>

            <div :class="$style.keywords">
                <Tag v-for="keyword in actualKeywords.keywords" :key="keyword" color="secondary">{{keyword}}</Tag>
                <span v-if="actualKeywords.more" :class="$style.more">...</span>
            </div>
        </Block>
    </div>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.item
    height: 48px
    padding: 2px 6px
    box-sizing: border-box

.row
    height: 100%
    display: flex
    align-items: center
    gap: size.$spacing-2
    padding: 0 size.$spacing-3
    cursor: pointer
    transition: background-color size.$duration-fast size.$ease-std

    &.hover
        background-color: color-mix(in srgb, var(--color-text) 4%, var(--color-grouped))

.identity
    flex: 1 1 28%
    min-width: 0
    display: flex
    align-items: center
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
    display: flex
    align-items: baseline
    gap: size.$spacing-2

.name
    flex: 0 1 auto
    min-width: 0
    font-weight: 650
    white-space: nowrap
    overflow: hidden
    text-overflow: ellipsis

.aliases
    flex: 1 1 auto
    min-width: 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    white-space: nowrap
    overflow: hidden
    text-overflow: ellipsis

.parent
    flex: 0 0 148px
    min-width: 0
    display: flex
    align-items: center
    gap: size.$spacing-1
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

    span
        min-width: 0
        overflow: hidden
        text-overflow: ellipsis
        white-space: nowrap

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

.score
    flex: 0 0 44px
    display: inline-flex
    align-items: center
    justify-content: flex-end
    gap: 0.25em
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.count
    flex: 0 0 56px
    text-align: right
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.keywords
    flex: 1 1 32%
    min-width: 0
    display: flex
    align-items: center
    gap: size.$spacing-1
    height: 24px
    overflow: hidden

.more
    flex: 0 0 auto
    color: var(--color-text-secondary)
    font-weight: 650
</style>
