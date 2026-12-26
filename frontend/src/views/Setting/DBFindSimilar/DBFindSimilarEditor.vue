<script setup lang="ts">
import { computed } from "vue"
import { Button } from "@/components/universal"
import { CheckBox } from "@/components/form"
import { SourceTagTypeListEditor } from "@/components-business/form-editor"
import { TaskConfig } from "@/functions/http-client/api/find-similar"
import { usePropertySot } from "@/utils/forms"
import { SettingRow } from "../layout"

const props = defineProps<{
    config: TaskConfig
}>()

const emit = defineEmits<{
    (e: "update:config", v: TaskConfig): void
}>()

const setValue = <K extends keyof TaskConfig>(key: K, value: TaskConfig[K]) => {
    emit("update:config", {...props.config, [key]: value})
}

const [filterBySourceTagType, filterBySourceTagTypeSot, saveFilterBySourceTagType] = usePropertySot(computed({
    get: () => props.config.filterBySourceTagType,
    set: (value) => setValue("filterBySourceTagType", value)
}))

</script>

<template>
    <div class="setting-card-heading">选用查找方案</div>
    <SettingRow check description="计算图像的特征指纹，比对出内容相似的图像。">
        <template #title>
            <CheckBox :value="config.findBySimilarity" @update:value="setValue('findBySimilarity', $event)">内容相似度判断</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check description="对于拥有相同的来源、ID、分页的图像，或拥有相同的来源、页名的图像，将其判定为相同项。">
        <template #title>
            <CheckBox :value="config.findBySourceIdentity" @update:value="setValue('findBySourceIdentity', $event)">来源一致性判断</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check description="对于拥有相同的来源、ID，但分页不同的图像，将其判定为关系相近项。">
        <template #title>
            <CheckBox :value="config.findBySourcePart" @update:value="setValue('findBySourcePart', $event)">来源近似性判断</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check description="对于来源的关联项相关的图像，将其判定为关系相近项。">
        <template #title>
            <CheckBox :value="config.findBySourceRelation" @update:value="setValue('findBySourceRelation', $event)">来源关系判断</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check description="对于来源的集合相关的图像，将其判定为关系相近项。">
        <template #title>
            <CheckBox :value="config.findBySourceBook" @update:value="setValue('findBySourceBook', $event)">来源集合判断</CheckBox>
        </template>
    </SettingRow>
    <div class="setting-card-heading">相似项查找范围</div>
    <SettingRow check description="对于每一个待处理的任务项，按照下列可选范围查找其可能的相似项。">
        <template #title>
            <CheckBox :value="config.filterInCurrentScope" @update:value="setValue('filterInCurrentScope', $event)">当前待处理的所有项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check>
        <template #title>
            <CheckBox :value="config.filterByPartition" @update:value="setValue('filterByPartition', $event)">相同时间分区的项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check>
        <template #title>
            <CheckBox :value="config.filterByAuthor" @update:value="setValue('filterByAuthor', $event)">相同作者标签的项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check>
        <template #title>
            <CheckBox :value="config.filterByTopic" @update:value="setValue('filterByTopic', $event)">相同主题标签的项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check>
        <template #title>
            <CheckBox :value="config.filterBySourcePart" @update:value="setValue('filterBySourcePart', $event)">相同来源、ID的项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check>
        <template #title>
            <CheckBox :value="config.filterBySourceBook" @update:value="setValue('filterBySourceBook', $event)">相同来源集合的项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow check>
        <template #title>
            <CheckBox :value="config.filterBySourceRelation" @update:value="setValue('filterBySourceRelation', $event)">来源关系相关的项</CheckBox>
        </template>
    </SettingRow>
    <SettingRow stack title="来源类型标签过滤器" description="根据指定的来源标签类型，选择此类型的标签，过滤持有相同来源标签的项。">
        <div class="setting-control mt-2">
            <SourceTagTypeListEditor v-model:value="filterBySourceTagType"/>
            <Button v-if="filterBySourceTagTypeSot" mode="filled" type="primary" icon="save" square @click="saveFilterBySourceTagType"/>
        </div>
    </SettingRow>
</template>
