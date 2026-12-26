<script setup lang="ts">
import { Icon } from "@/components/universal"
import { CheckBox, ColorPicker } from "@/components/form"
import { useSettingMeta } from "@/services/setting"
import { TOPIC_TYPES, TOPIC_TYPE_NAMES, TOPIC_TYPE_ICONS, AUTHOR_TYPES, AUTHOR_TYPE_NAMES, AUTHOR_TYPE_ICONS } from "@/constants/entity"
import { SettingPage, SettingSection, SettingRow } from "../layout"

const { data: settingMeta } = useSettingMeta()

</script>

<template>
    <SettingPage v-if="!!settingMeta">
        <SettingSection title="标签颜色">
            <SettingRow title="主题" stack>
                <div class="setting-color-grid">
                    <div v-for="topic in TOPIC_TYPES" :key="topic" class="setting-color-item">
                        <ColorPicker v-model:value="settingMeta.topicColors[topic]"/>
                        <Icon :icon="TOPIC_TYPE_ICONS[topic]"/>
                        <span>{{TOPIC_TYPE_NAMES[topic]}}</span>
                    </div>
                </div>
            </SettingRow>
            <SettingRow title="作者" stack>
                <div class="setting-color-grid">
                    <div v-for="author in AUTHOR_TYPES" :key="author" class="setting-color-item">
                        <ColorPicker v-model:value="settingMeta.authorColors[author]"/>
                        <Icon :icon="AUTHOR_TYPE_ICONS[author]"/>
                        <span>{{AUTHOR_TYPE_NAMES[author]}}</span>
                    </div>
                </div>
            </SettingRow>
        </SettingSection>
        <SettingSection title="杂项">
            <SettingRow check description="创建或向集合添加分属不同时间分区的项时，允许选择一个时间分区，将项聚集到此分区中。">
                <template #title>
                    <CheckBox v-model:value="settingMeta.centralizeCollection">向集合添加不同分区的项时聚集集合</CheckBox>
                </template>
            </SettingRow>
            <SettingRow check description="更改项的排序时间时，根据排序时间自动更改时间分区。">
                <template #title>
                    <CheckBox v-model:value="settingMeta.bindingPartitionWithOrderTime">将排序时间的更改同步至时间分区</CheckBox>
                </template>
            </SettingRow>
            <SettingRow check description="通过拖放位置、创建集合等方式修改排序时间时，会在项之间过于靠近时自动调整，使其保持一定的距离，以避免项集中。">
                <template #title>
                    <CheckBox v-model:value="settingMeta.tuningOrderTime">自动微调排序时间</CheckBox>
                </template>
            </SettingRow>
            <SettingRow check description="更改图库项目时，如果Tagme标记的部分发生变更，则自动去除这部分的Tagme标记。">
                <template #title>
                    <CheckBox v-model:value="settingMeta.autoCleanTagme">自动清理Tagme</CheckBox>
                </template>
            </SettingRow>
            <SettingRow v-if="settingMeta.autoCleanTagme" indent check>
                <template #title>
                    <CheckBox v-model:value="settingMeta.mainlyByArtistAuthor">根据画师标签映射关系清理Tagme</CheckBox>
                </template>
                <template #description>
                    存在画师类型标签映射时，则只根据这部分标签是否满足清理要求来去除Tagme标记。仅适用于导入时的自动标签映射。
                </template>
            </SettingRow>
            <SettingRow v-if="settingMeta.autoCleanTagme" indent check>
                <template #title>
                    <CheckBox v-model:value="settingMeta.onlyCharacterTopic">以角色类型作为主题标签核心</CheckBox>
                </template>
                <template #description>
                    仅在角色标签发生变更时，才自动去除Tagme标记。适用于自动标签映射或编辑标签等多种情况。
                </template>
            </SettingRow>
            <SettingRow check>
                <template #title>
                    <CheckBox v-model:value="settingMeta.resolveTagConflictByParent">推导时根据父主题限制角色主题</CheckBox>
                </template>
                <template #description>
                    存在角色类型标签映射时，仅当其父主题的标签映射也存在时，才允许推导得到该角色主题。适用于自动标签映射或编辑标签等多种情况。
                </template>
            </SettingRow>
        </SettingSection>
    </SettingPage>
</template>
