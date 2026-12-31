<script setup lang="ts">
import { Button } from "@/components/universal"
import { CheckBox, NumberInput } from "@/components/form"
import { ThemeSelector } from "@/components-business/form-editor"
import { useAppearance, useAppEnv } from "@/functions/app"
import { useSettingAuth, useSettingServer } from "@/services/setting"
import { usePropertySot } from "@/utils/forms"
import { toRefNullable } from "@/utils/reactivity"
import { SettingPage, SettingSection, SettingRow } from "../layout"
import AppGeneralPasswordBox from "./AppGeneralPasswordBox.vue"
import AppGeneralBrowserBox from "./AppGeneralBrowserBox.vue"

const { platform } = useAppEnv()

const appearance = useAppearance()

const { data: auth, updatePassword } = useSettingAuth()

const { data: server } = useSettingServer()

const [timeOffsetHour, timeOffsetHourSot, saveTimeOffsetHour] = usePropertySot(toRefNullable(server, "timeOffsetHour"))

</script>

<template>
    <SettingPage>
        <SettingSection v-if="!!appearance" title="主题" padded>
            <ThemeSelector v-model:theme="appearance.theme"/>
        </SettingSection>
        <SettingSection v-if="!!auth" title="安全选项">
            <AppGeneralPasswordBox :has-password="!!auth.hasPassword" @update:password="updatePassword"/>
            <SettingRow v-if="platform === 'darwin'" check>
                <template #title>
                    <CheckBox v-model:value="auth.touchID">使用Touch ID进行登录认证</CheckBox>
                </template>
            </SettingRow>
            <SettingRow v-if="auth?.mode !== 'remote'" check description="在登录通过之前就启动核心服务，以加快启动速度。">
                <template #title>
                    <CheckBox v-if="auth.hasPassword" v-model:value="auth.fastboot">快速启动</CheckBox>
                    <CheckBox v-else disabled>快速启动</CheckBox>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-if="!!server" title="时间偏移">
            <SettingRow title="日期分界偏移" description="0点之后，延迟一定时间内的时间点仍然视作前一天。这个偏移作用于包括导入、时间分区、主页的方方面面。">
                <template #control>
                    <div class="setting-control">
                        <NumberInput :min="-23" :max="23" width="half" v-model:value="timeOffsetHour"/>
                        <span class="setting-unit">小时</span>
                        <Button v-if="timeOffsetHourSot" mode="filled" type="primary" icon="save" square @click="saveTimeOffsetHour"/>
                    </div>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection title="外部链接" padded>
            <AppGeneralBrowserBox/>
        </SettingSection>
    </SettingPage>
</template>
