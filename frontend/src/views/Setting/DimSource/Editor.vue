<script setup lang="ts">
import { toRef } from "vue"
import { Input } from "@/components/form"
import { Icon, Tag } from "@/components/universal"
import { Collapse } from "@/components/layout"
import { FormEditKit } from "@/components/interaction"
import { Site } from "@/functions/http-client/api/setting"
import { useFetchEndpoint } from "@/functions/fetch"
import { useMessageBox } from "@/modules/message-box"
import { SITE_ICONS, SITE_FEATURES, SITE_FEATURE_DESCRIPTIONS } from "@/constants/site"
import { checkVariableName } from "@/utils/validation"
import { objects } from "@/utils/primitives"
import TagTypeEditor from "./TagTypeEditor.vue"
import TagTypeMappingEditor from "./TagTypeMappingEditor.vue"
import AdditionalFieldEditor from "./AdditionalFieldEditor.vue"
import SourceLinkRuleEditor from "./SourceLinkRuleEditor.vue"

const props = defineProps<{
    name: string
    ordinal: number
}>()

const emit = defineEmits<{
    (e: "close"): void
}>()

const message = useMessageBox()

const { data, setData, deleteData } = useFetchEndpoint({
    path: toRef(props, "name"),
    get: client => client.setting.source.site.get,
    update: client => client.setting.source.site.update,
    delete: client => client.setting.source.site.delete,
    afterDelete() {
        emit("close")
    },
})

const setTitle = async (title: string) => {
    return (title || null) === data.value?.title || await setData({ title: title || null })
}

const setAdditionalInfo = async (additionalInfo: Site["additionalInfo"]) => {
    for(const { field, label } of additionalInfo) {
        if(!checkVariableName(field)) {
            message.showOkMessage("prompt", "附加信息条目字段名错误。", "字段名必须以大小写字母开头，且仅允许包含大小写字母、数字、下划线。")
            return
        }else if(!label.trim()) {
            message.showOkMessage("prompt", "附加信息条目显示名称错误。", "显示名称不能设置为空。")
            return
        }
    }
    return objects.deepEquals(additionalInfo, data.value?.additionalInfo) || await setData({ additionalInfo })
}

const setSourceLinkRules = async (sourceLinkRules: Site["sourceLinkRules"]) => {
    for(const rule of sourceLinkRules) {
        if(!rule.trim()) {
            message.showOkMessage("prompt", "链接条目错误。", "链接内容不能为空。")
            return
        }
    }
    return objects.deepEquals(sourceLinkRules, data.value?.sourceLinkRules) || await setData({ sourceLinkRules })
}

const setTagTypes = async (tagTypes: Site["tagTypes"]) => {
    for(const rule of tagTypes) {
        if(!rule.trim()) {
            message.showOkMessage("prompt", "标签类型条目错误。", "标签类型内容不能为空。")
            return
        }
    }
    return objects.deepEquals(tagTypes, data.value?.tagTypes) || await setData({ tagTypes })
}

const setTagTypeMappings = async (tagTypeMappings: Site["tagTypeMappings"]) => {
    return objects.deepEquals(tagTypeMappings, data.value?.tagTypeMappings) || await setData({ tagTypeMappings })
}

const trash = async () => {
    if(await message.showYesNoMessage("warn", "确定删除此站点吗？", "此操作不可撤回。")) {
        await deleteData()
    }
}

</script>

<template>
    <div :class="$style.header">
        <span :class="$style.kind">{{ data?.isBuiltin ? '内建站点' : '自定义站点'}}</span>
        <a class="is-font-size-small has-text-danger" @click="trash"><Icon class="mr-1" icon="trash"/>删除站点</a>
    </div>
    <div v-if="data !== null" :class="$style.identity">
        <div :class="$style['main-icon']">
            <img v-if="data.isBuiltin" :src="SITE_ICONS[name]" alt="site icon"/>
            <Icon v-else icon="file-invoice"/>
        </div>
        <div :class="$style.title">
            <FormEditKit :value="data.title" :set-value="setTitle" :editable="!data.isBuiltin">
                <template #default="{ value }">
                    <span :class="$style['title-text']">{{value}}</span>
                </template>
                <template #edit="{ value, setValue, save }">
                    <Input width="fullwidth" placeholder="站点显示名称" :value="value" @update:value="setValue" update-on-input @enter="save"/>
                </template>
            </FormEditKit>
        </div>
        <span :class="$style.name">({{name}})</span>
    </div>
    <div v-if="data !== null" :class="$style.meta">
        <div>
            <div :class="$style['meta-label']">ID类型</div>
            <Tag :icon="data.idMode === 'STRING' ? 'font' : '1'" :color="data.idMode === 'STRING' ? 'primary' : undefined">{{data.idMode === 'STRING' ? '字符类型ID' : '数字类型ID'}}</Tag>
        </div>
        <div>
            <div :class="$style['meta-label']">分页</div>
            <Tag :icon="data.partMode !== 'NO' ? 'check' : 'close'" :color="data.partMode !== 'NO' ? 'primary' : undefined">{{data.partMode === 'PAGE_WITH_NAME' ? '允许分页和可选页名' : data.partMode === 'PAGE' ? '允许分页' : '不允许分页'}}</Tag>
        </div>
    </div>
    <div v-if="SITE_FEATURES[name]?.length" :class="$style.features">
        <p v-for="item in SITE_FEATURES[name]" :key="item" class="secondary-text">
            <Icon class="mr-1" icon="exclamation-triangle"/>{{SITE_FEATURE_DESCRIPTIONS[item]}}
        </p>
    </div>
    <div v-if="data !== null" :class="$style.block">
        <div :class="$style['block-title']">附加字段</div>
        <AdditionalFieldEditor :additional-info="data.additionalInfo" @update:additional-info="setAdditionalInfo" :editable="!data.isBuiltin"/>
    </div>
    <div v-if="data !== null" :class="$style.block">
        <div :class="$style['block-title']">来源标签类型</div>
        <TagTypeEditor :tag-types="data.tagTypes" @update:tag-types="setTagTypes" :editable="!data.isBuiltin"/>
    </div>
    <Collapse v-if="data !== null" :class="$style.block" title="来源标签类型映射" memory-bucket="setting/sites/collapse/tag-type-mappings">
        <TagTypeMappingEditor class="mt-2" :tag-type-mappings="data.tagTypeMappings" @update:tag-type-mappings="setTagTypeMappings" :editable="!data.isBuiltin"/>
    </Collapse>
    <Collapse v-if="data !== null" :class="$style.block" title="链接" memory-bucket="setting/sites/collapse/source-link-rules">
        <SourceLinkRuleEditor class="mt-2" :source-link-rules="data.sourceLinkRules" @update:source-link-rules="setSourceLinkRules" :editable="!data.isBuiltin"/>
    </Collapse>
</template>

<style module lang="sass">
@use "@/styles/base/size"

.header
    display: flex
    align-items: center
    justify-content: space-between
    margin-bottom: size.$spacing-3

.kind
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    font-weight: 600
    letter-spacing: 0.04em

.identity
    display: flex
    align-items: center
    gap: size.$spacing-2
    min-width: 0

.main-icon
    position: relative
    flex: 0 0 auto
    width: 28px
    height: 28px
    border-radius: size.$radius-size-std
    background-color: var(--color-fill-hover)
    > img, svg
        position: absolute
        left: 50%
        top: 50%
        transform: translate(-50%, -50%)
        display: inline-block
        width: 18px
        height: 18px

.title
    min-width: 0

.title-text
    font-size: size.$font-size-large
    font-weight: 650
    line-height: 1.3

.name
    color: var(--color-text-secondary)
    font-size: size.$font-size-small

.meta
    display: flex
    gap: size.$spacing-6
    margin-top: size.$spacing-4

.meta-label
    margin-bottom: size.$spacing-1
    color: var(--color-text-secondary)
    font-size: size.$font-size-small
    font-weight: 600

.features
    margin-top: size.$spacing-3

.block
    margin-top: size.$spacing-4

.block-title
    margin-bottom: size.$spacing-2
    font-weight: 650
</style>
