<script setup lang="ts">
import { Button } from "@/components/universal"
import { Input } from "@/components/form"
import { BottomLayout, MiddleLayout } from "@/components/layout"
import { useNoteDetailContext } from "@/services/main/note"
import { useAppEnv } from "@/functions/app"

const { platform } = useAppEnv()

defineProps<{
    embedded?: boolean
}>()

const { paneState, form, setTitle, setContent, submit, toggleCompleted, togglePinned, deleteItem } = useNoteDetailContext()

</script>

<template>
    <BottomLayout :class="embedded ? $style.embedded : 'fixed'">
        <template #top>
            <MiddleLayout :class="[$style.toolbar, embedded ? null : 'app-region', !embedded && platform === 'darwin' ? $style['darwin-margin'] : null]">
                <template #left>
                    <Button square icon="arrow-left" title="返回" @click="paneState.closeView"/>
                </template>
                <template #right>
                    <Button v-if="paneState.mode.value === 'detail'" square type="danger" icon="trash" title="删除" @click="deleteItem"/>
                </template>
            </MiddleLayout>
        </template>

        <template #gap>
            <div :class="$style.gap">
                <div :class="[$style.paper, form.completed ? $style.completed : null, form.pinned ? $style.pinned : null]">
                    <div :class="$style.title">
                        <Button v-if="!form.pinned" round square :mode="form.completed ? 'light' : undefined" :type="form.completed ? 'primary' : 'secondary'" icon="check" title="标记为已完成" @click="toggleCompleted"/>
                        <Input :class="$style['title-input']" tabindex="1" size="large" auto-focus placeholder="标题" :value="form.title" update-on-input @update:value="setTitle" @enter="submit" @change="submit"/>
                        <Button square :type="form.pinned ? 'primary' : 'secondary'" :mode="form.pinned ? 'light' : undefined" icon="lock" title="锁定" @click="togglePinned"/>
                    </div>
                    <Input :class="$style.content" tabindex="2" type="textarea" placeholder="开始书写…" :value="form.content" update-on-input @update:value="setContent" @change="submit"/>
                </div>
            </div>
        </template>
    </BottomLayout>
</template>

<style module lang="sass">
@use "sass:math"
@use "@/styles/base/size"

.embedded
    position: relative
    width: 100%
    height: 100%

.toolbar
    padding: size.$spacing-1 0 size.$spacing-2

.darwin-margin
    $content-margin-size: math.div(size.$title-bar-height - size.$element-height-std, 2)
    padding-left: #{$content-margin-size + size.$macos-buttons-width}

.gap
    flex: 1 1 auto
    min-height: 0
    display: flex
    flex-direction: column
    padding-bottom: size.$spacing-2

.paper
    flex: 1 1 auto
    min-height: 0
    display: flex
    flex-direction: column
    padding: size.$spacing-4 size.$spacing-4 size.$spacing-3
    background-color: var(--color-grouped)
    border-radius: size.$radius-size-very-large
    box-sizing: border-box

.title
    display: flex
    flex-wrap: nowrap
    align-items: center
    gap: size.$spacing-2
    padding-bottom: size.$spacing-3
    border-bottom: var(--hairline) solid var(--color-separator)

    > button
        flex-shrink: 0

.title-input
    flex: 1 1 auto
    min-width: 0
    width: 100%
    height: auto !important
    padding: 0 !important
    border: none !important
    border-radius: 0 !important
    background: transparent !important
    box-shadow: none !important
    color: var(--color-text)
    font-size: size.$font-size-h3 !important
    font-weight: 650
    line-height: 1.3

    &:focus
        border: none !important
        box-shadow: none !important

.completed .title-input
    color: var(--color-text-secondary)

.content
    flex: 1 1 auto
    min-height: 0
    width: 100%
    height: 100% !important
    max-height: none !important
    margin-top: size.$spacing-3
    padding: 0 0 0 calc(#{size.$element-height-std} + #{size.$spacing-2}) !important
    border: none !important
    border-radius: 0 !important
    background: transparent !important
    box-shadow: none !important
    resize: none !important
    line-height: 1.65
    font-size: size.$font-size-large

.pinned .content
    padding-left: 0 !important

    &:focus
        border: none !important
        box-shadow: none !important
</style>
