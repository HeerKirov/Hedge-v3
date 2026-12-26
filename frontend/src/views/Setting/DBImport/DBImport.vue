<script setup lang="ts">
import { CheckBox, NumberInput, Select } from "@/components/form"
import { MetaType } from "@/functions/http-client/api/all"
import { OrderTimeType } from "@/functions/http-client/api/setting"
import { useSettingClientStorage, useSettingImport } from "@/services/setting"
import { SettingPage, SettingSection, SettingRow } from "../layout"
import DBImportSourceRule from "./DBImportSourceRule.vue"
import DBImportDirectoriesEditor from "./DBImportDirectoriesEditor.vue"

const { data: settingImport } = useSettingImport()

const { data: clientStorage } = useSettingClientStorage()

const updateReflectMetaTagTypes = (metaType: MetaType, value: boolean) => {
    if(value && !settingImport.value!.reflectMetaTagType.includes(metaType)) settingImport.value!.reflectMetaTagType = [...settingImport.value!.reflectMetaTagType, metaType]
    else if(!value && settingImport.value!.reflectMetaTagType.includes(metaType)) settingImport.value!.reflectMetaTagType = settingImport.value!.reflectMetaTagType.filter(i => i !== metaType)
}

const timeTypes: {value: OrderTimeType, label: string}[] = [
    {value: "IMPORT_TIME", label: "项目导入时间"},
    {value: "CREATE_TIME", label: "文件创建时间"},
    {value: "UPDATE_TIME", label: "文件修改时间"}
]

const convertFormatItems: {value: string, label: string}[] = [
    {value: "", label: "不转换"},
    {value: "jpg", label: "JPEG"},
    {value: "webp", label: "WEBP"}
]

const setAutoConvertFormat = (value: string) => {
    settingImport.value!.autoConvertFormat = value === "" ? null : value
}

</script>

<template>
    <SettingPage>
        <SettingSection v-if="!!settingImport" title="导入行为">
            <SettingRow check description="导入文件时，通过文件名分析导入项目的来源数据。">
                <template #title>
                    <CheckBox v-model:value="settingImport.autoAnalyseSourceData">分析来源数据</CheckBox>
                </template>
            </SettingRow>
            <SettingRow indent check description="导入文件时，无法分析获得来源数据的项目将被阻止。">
                <template #title>
                    <CheckBox :disabled="!settingImport.autoAnalyseSourceData" v-model:value="settingImport.preventNoneSourceData">阻止无来源的导入</CheckBox>
                </template>
            </SettingRow>
            <SettingRow check description="导入文件时，自动设置导入项目的Tagme。">
                <template #title>
                    <CheckBox v-model:value="settingImport.setTagmeOfTag">设定Tagme</CheckBox>
                </template>
            </SettingRow>
            <SettingRow title="排序时间方案" description="使用选定的属性作为导入项目的排序时间。当选定的属性不存在时，自动选择其他属性。">
                <template #control>
                    <Select :items="timeTypes" v-model:value="settingImport.setOrderTimeBy"/>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-if="!!settingImport" title="标签映射">
            <SettingRow check description="导入文件时，若来源数据已存在，则会利用现有的标签映射规则，自动为导入项目添加元数据标签。">
                <template #title>
                    <CheckBox v-model:value="settingImport.autoReflectMetaTag">导入时标签映射</CheckBox>
                </template>
            </SettingRow>
            <SettingRow indent description="启用哪些类型的元数据标签映射。">
                <template #title>
                    <div class="setting-control">
                        <CheckBox :disabled="!settingImport.autoReflectMetaTag" :value="settingImport.reflectMetaTagType.includes('TAG')" @update:value="updateReflectMetaTagTypes('TAG', $event)">标签</CheckBox>
                        <CheckBox :disabled="!settingImport.autoReflectMetaTag" :value="settingImport.reflectMetaTagType.includes('TOPIC')" @update:value="updateReflectMetaTagTypes('TOPIC', $event)">主题</CheckBox>
                        <CheckBox :disabled="!settingImport.autoReflectMetaTag" :value="settingImport.reflectMetaTagType.includes('AUTHOR')" @update:value="updateReflectMetaTagTypes('AUTHOR', $event)">作者</CheckBox>
                    </div>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-if="!!settingImport" title="文件处理">
            <SettingRow title="自动转换格式" description="导入文件时，将超过阈值的 PNG 转换为所选格式，以在几乎不影响质量的前提下减少容量。">
                <template #control>
                    <Select :items="convertFormatItems" :value="settingImport.autoConvertFormat ?? ''" @update:value="setAutoConvertFormat"/>
                </template>
            </SettingRow>
            <SettingRow title="PNG格式转换阈值">
                <template #control>
                    <div class="setting-control">
                        <NumberInput width="half" :disabled="settingImport.autoConvertFormat == null" v-model:value="settingImport.autoConvertPNGThresholdSizeMB" :min="0"/>
                        <span class="setting-unit">MiB</span>
                    </div>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-if="!!clientStorage" title="监听自动导入" description="此功能可以监听数个本地目录，向这些目录写入文件时，自动导入这些文件。">
            <SettingRow stack>
                <DBImportDirectoriesEditor v-model:value="clientStorage.fileWatchPaths"/>
            </SettingRow>
            <SettingRow check description="程序启动时，自动将此功能设置为开启状态。">
                <template #title>
                    <CheckBox v-model:value="clientStorage.autoFileWatch">自动开启</CheckBox>
                </template>
            </SettingRow>
            <SettingRow check description="此功能开启时，将首先扫描目录中已存在的文件。">
                <template #title>
                    <CheckBox v-model:value="clientStorage.fileWatchInitialize">首先扫描已存在文件</CheckBox>
                </template>
            </SettingRow>
            <SettingRow check description="导入文件时，将文件从原位置移除。">
                <template #title>
                    <CheckBox v-model:value="clientStorage.fileWatchMoveMode">移除已被导入的文件</CheckBox>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-if="!!settingImport" title="来源解析规则" padded>
            <p>对于<b>内置</b>来源站点，内置统一的来源解析规则:</p>
            <div class="setting-code mt-2">
                <code>{站点标识名称}_{ID}<span class="has-text-secondary">[</span>_{页码}<span class="has-text-secondary">[</span>_{页名}<span class="has-text-secondary">]]</span></code>
                <span class="secondary-text">页码、页名会根据站点的分页规则可选。</span>
            </div>
            <p class="mt-2">除此之外，可以使用正则表达式为自定义站点添加解析规则，或为内置站点追加额外的规则。</p>
            <DBImportSourceRule class="mt-3" v-model:rules="settingImport.sourceAnalyseRules"/>
        </SettingSection>
    </SettingPage>
</template>
