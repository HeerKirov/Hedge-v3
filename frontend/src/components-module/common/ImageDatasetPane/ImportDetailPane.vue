<script setup lang="ts">
import { computed, ref } from "vue"
import { BasePane } from "@/components/layout"
import { Icon, Block, Button, ThumbnailImage } from "@/components/universal"
import { Input } from "@/components/form"
import { FormEditKit } from "@/components/interaction"
import { SourceInfo, FileInfoDisplay } from "@/components-business/form-display"
import { SourceIdentityEditor } from "@/components-business/form-editor"
import { SourceDataPath } from "@/functions/http-client/api/all"
import { useImportDetailPane } from "@/services/main/import"
import { usePopupMenu } from "@/modules/popup-menu"
import { datetime, date } from "@/utils/datetime"

defineEmits<{
    (e: "close"): void
}>()

const { data, selector: { selected }, gotoIllust, showStatusInfoMessage, openImagePreview, analyseTime, retryAllowNoSource, retryWithSource, setFileName } = useImportDetailPane()

const sourceDataEditorSwitch = ref(false)
const sourceDataPathEditor = ref<SourceDataPath | null>(null)

const saveSourceDataPath = async () => {
    if(sourceDataPathEditor.value !== null && await retryWithSource(sourceDataPathEditor.value)) {
        sourceDataEditorSwitch.value = false
        sourceDataPathEditor.value = null
    }
}

const analyseTimeMenu = usePopupMenu([
    {type: "normal", label: "重新生成时间属性", enabled: false},
    {type: "separator"},
    {type: "normal", label: "根据创建时间生成", enabled: data.value?.status === "COMPLETED", click: () => analyseTime("CREATE_TIME")},
    {type: "normal", label: "根据修改时间生成", enabled: data.value?.status === "COMPLETED", click: () => analyseTime("UPDATE_TIME")},
    {type: "normal", label: "根据导入时间生成", enabled: data.value?.status === "COMPLETED", click: () => analyseTime("IMPORT_TIME")}
])

const sourceAnalyseNoneMenu = usePopupMenu([
    {type: "normal", label: "允许无来源数据", click: retryAllowNoSource},
    {type: "normal", label: "编写来源数据", click: () => sourceDataEditorSwitch.value = true},
])

const hasStatusIssue = computed(() => {
    const status = data.value?.statusInfo
    if(status === null || status === undefined) return false
    return !!(status.thumbnailError || status.fingerprintError || status.sourceAnalyseError || status.sourceAnalyseNone || status.messages?.length || sourceDataEditorSwitch.value)
})

</script>

<template>
    <BasePane :show-close-button="false">
        <template #title>
            <p :class="$style.title">
                <span v-if="selected.length > 1">已选择<b>{{selected.length}}</b>项</span>
                <i v-else-if="selected.length <= 0">未选择任何项</i>
            </p>
        </template>
        <template #top>
            <ThumbnailImage class="is-cursor-zoom-in" :aspect="1" :file="data?.filePath?.thumbnail"
                            :draggable-file="data?.filePath?.original" :drag-icon-file="data?.filePath?.sample"
                            :original-filename="data?.fileName" @click="openImagePreview"/>
        </template>

        <div v-if="!!data" :class="$style.pane">
            <section :class="$style.card">
                <FormEditKit :class="$style.filename" :value="data.fileName" :set-value="setFileName">
                    <template #default="{ value }">
                        <p class="selectable word-wrap-anywhere">{{value}}</p>
                    </template>
                    <template #edit="{ value, setValue, save }">
                        <Input width="fullwidth" placeholder="文件名" :value="value" @update:value="setValue" @enter="save" auto-focus/>
                    </template>
                </FormEditKit>
                <p v-if="data.fileCreateTime" :class="$style.meta" @contextmenu="analyseTimeMenu.popup()">文件创建时间 {{datetime.toSimpleFormat(data.fileCreateTime)}}</p>
                <p v-if="data.fileUpdateTime" :class="$style.meta" @contextmenu="analyseTimeMenu.popup()">文件修改时间 {{datetime.toSimpleFormat(data.fileUpdateTime)}}</p>
                <p v-if="data.importTime" :class="$style.meta" @contextmenu="analyseTimeMenu.popup()">文件导入时间 {{datetime.toSimpleFormat(data.importTime)}}</p>
                <FileInfoDisplay :class="$style['file-info']"
                    :extension="data.illust?.extension"
                    :play-type="data.illust?.playType"
                    :file-size="data.illust?.size"
                    :resolution-height="data.illust?.resolutionHeight"
                    :resolution-width="data.illust?.resolutionWidth"
                    :video-duration="data.illust?.videoDuration"
                />
            </section>
            <section v-if="data.statusInfo !== null && hasStatusIssue" :class="$style.card">
                <Block v-if="data.statusInfo.thumbnailError" :class="$style.error" mode="light" color="danger" @click="showStatusInfoMessage('thumbnailError')"><Icon icon="exclamation-triangle"/>错误：缩略图生成失败。</Block>
                <Block v-if="data.statusInfo.fingerprintError" :class="$style.error" mode="light" color="danger" @click="showStatusInfoMessage('fingerprintError')"><Icon icon="exclamation-triangle"/>错误：指纹生成失败。</Block>
                <Block v-if="data.statusInfo.sourceAnalyseError" :class="$style.error" mode="light" color="danger" @click="showStatusInfoMessage('sourceAnalyseError')"><Icon icon="exclamation-triangle"/>错误：来源数据解析失败。</Block>
                <Block v-if="data.statusInfo.sourceAnalyseNone" :class="$style.error" mode="light" color="danger" @click="showStatusInfoMessage('sourceAnalyseNone')" @contextmenu="sourceAnalyseNoneMenu.popup()"><Icon icon="exclamation-triangle"/>错误：无来源数据。</Block>
                <Block v-if="!data.statusInfo.thumbnailError && !data.statusInfo.fingerprintError && !data.statusInfo.sourceAnalyseError && !data.statusInfo.sourceAnalyseNone && data.statusInfo.messages?.length" :class="$style.error" mode="light" color="danger" @click="showStatusInfoMessage('else')"><Icon icon="exclamation-triangle"/>发生内部错误。</Block>
                <template v-if="sourceDataEditorSwitch">
                    <SourceIdentityEditor :class="$style.editor" v-model:source="sourceDataPathEditor" @enter="saveSourceDataPath"/>
                    <Button :class="$style.save" type="primary" mode="light" size="small" icon="save" @click="saveSourceDataPath">保存</Button>
                </template>
            </section>
            <section v-if="data.illust !== null" :class="$style.card">
                <div :class="[$style.locate, $style.clickable]" @click="gotoIllust">
                    <span :class="$style.identity"><Icon icon="id-card"/><b class="selectable">{{ data.illust.id }}</b></span>
                    <a>在图库定位此项<Icon icon="angle-double-right"/></a>
                </div>
                <SourceInfo :class="$style.source" :source="data.illust.source ?? null"/>
                <p :class="$style.meta">时间分区 {{date.toISOString(data.illust.partitionTime)}}</p>
                <p :class="$style.meta">排序时间 {{datetime.toSimpleFormat(data.illust.orderTime)}}</p>
            </section>
        </div>
        <p v-else :class="$style.empty">选择一项以查看详情</p>
    </BasePane>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.title
    display: flex
    align-items: center
    height: 100%
    margin: 0
    padding: 0 size.$spacing-2
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

    b
        margin: 0 0.2em
        color: var(--color-text)
        font-weight: 650

    i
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

.filename
    font-weight: 650
    line-height: 1.35

    p
        margin: 0

.meta
    margin: size.$spacing-2 0 0
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.file-info
    display: block
    margin-top: size.$spacing-2

.error
    padding: size.$spacing-1 size.$spacing-2
    font-size: size.$font-size-small
    cursor: pointer

    & + &
        margin-top: size.$spacing-1

.editor
    display: block
    margin-top: size.$spacing-2

.save
    width: 100%
    margin-top: size.$spacing-2

.locate
    display: flex
    align-items: center
    justify-content: space-between
    gap: size.$spacing-2

    a
        display: inline-flex
        align-items: center
        gap: 0.25em
        flex: 0 0 auto
        font-size: size.$font-size-small

.identity
    display: inline-flex
    align-items: center
    gap: size.$spacing-2
    min-width: 0

.clickable
    cursor: pointer

.source
    display: block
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
