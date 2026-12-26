<script setup lang="ts">
import { computed } from "vue"
import { Button } from "@/components/universal"
import { NumberInput } from "@/components/form"
import { useClientCacheStatus, useSettingClientStorage } from "@/services/setting"
import { numbers } from "@/utils/primitives"
import { usePropertySot } from "@/utils/forms"
import { toRefNullable } from "@/utils/reactivity"
import { SettingSection, SettingRow } from "../layout"

const { data: clientStorage } = useSettingClientStorage()

const { cacheStatus, cleanCache } = useClientCacheStatus()

const [cacheCleanIntervalDay, cacheCleanIntervalDaySot, saveCacheCleanIntervalDay] = usePropertySot(toRefNullable(clientStorage, "cacheCleanIntervalDay"))

const cacheSize = computed(() => {
    if(cacheStatus.value !== null) {
        const mib = cacheStatus.value.cacheSize / (1024 * 1024)
        if(mib >= 1024) {
            return `${numbers.round2decimal(mib / 1024)}GiB`
        }else{
            return `${numbers.round2decimal(mib)}MiB`
        }
    }else{
        return ""
    }
})

</script>

<template>
    <SettingSection title="缓存位置" description="访问归档中的文件或在本地目录打开文件时，文件会被提取至缓存位置。长时间未访问的缓存文件会被定期自动清理。">
        <SettingRow title="当前缓存大小">
            <template #control>
                <div class="setting-control">
                    <b>{{ cacheSize }}</b>
                    <Button icon="trash" @click="cleanCache">清理全部缓存</Button>
                </div>
            </template>
        </SettingRow>
        <SettingRow title="自动清理期限">
            <template #control>
                <div class="setting-control">
                    <NumberInput width="half" v-model:value="cacheCleanIntervalDay" :min="1" :max="90"/>
                    <span class="setting-unit">天</span>
                    <Button v-if="cacheCleanIntervalDaySot" mode="filled" type="primary" icon="save" square @click="saveCacheCleanIntervalDay"/>
                </div>
            </template>
        </SettingRow>
    </SettingSection>
</template>
