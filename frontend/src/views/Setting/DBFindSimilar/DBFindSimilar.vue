<script setup lang="ts">
import { CheckBox } from "@/components/form"
import { useSettingFindSimilar } from "@/services/setting"
import { SettingPage, SettingSection, SettingRow } from "../layout"
import DBFindSimilarEditor from "./DBFindSimilarEditor.vue"

const { data: settingFindSimilar } = useSettingFindSimilar()

</script>

<template>
    <SettingPage v-if="!!settingFindSimilar">
        <SettingSection title="默认选项">
            <DBFindSimilarEditor v-model:config="settingFindSimilar.defaultTaskConf"/>
        </SettingSection>
        <SettingSection title="自动查找">
            <SettingRow check description="导入项目时，自动对新导入的项目执行相似项查找。查找使用默认查找选项，或使用下面的自动查找选项覆盖。">
                <template #title>
                    <CheckBox v-model:value="settingFindSimilar.autoFindSimilar">自动执行相似项查找</CheckBox>
                </template>
            </SettingRow>
            <SettingRow v-if="settingFindSimilar.autoFindSimilar" indent check>
                <template #title>
                    <CheckBox
                        :value="settingFindSimilar.autoTaskConf !== null"
                        @update:value="settingFindSimilar!.autoTaskConf = $event ? {...settingFindSimilar!.defaultTaskConf} : null">
                        使用单独的查找选项
                    </CheckBox>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-if="settingFindSimilar.autoFindSimilar && settingFindSimilar.autoTaskConf" title="自动查找选项">
            <DBFindSimilarEditor v-model:config="settingFindSimilar.autoTaskConf"/>
        </SettingSection>
    </SettingPage>
</template>
