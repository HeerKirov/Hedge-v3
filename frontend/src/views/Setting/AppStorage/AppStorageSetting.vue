<script setup lang="ts">
import { Button } from "@/components/universal"
import { CheckBox, NumberInput, Select } from "@/components/form"
import { useSettingStorage } from "@/services/setting"
import { usePropertySot } from "@/utils/forms"
import { toRefNullable } from "@/utils/reactivity"
import { SettingSection, SettingRow } from "../layout"
import StorageBox from "./StorageBox.vue"
import CacheBox from "./CacheBox.vue"

const { data: settingStorage } = useSettingStorage()

const [autoCleanTrashesIntervalDay, autoCleanTrashesIntervalDaySot, saveAutoCleanTrashesIntervalDay] = usePropertySot(toRefNullable(settingStorage, "autoCleanTrashesIntervalDay"))

const [blockMaxSize, blockMaxSizeSot, saveBlockMaxSize] = usePropertySot(toRefNullable(settingStorage, "blockMaxSizeMB"))

const [blockMaxCount, blockMaxCountSot, saveBlockMaxCount] = usePropertySot(toRefNullable(settingStorage, "blockMaxCount"))

const thumbnailFormatItems: {value: "jpg" | "webp", label: string}[] = [
    {value: "jpg", label: "JPEG"},
    {value: "webp", label: "WEBP"},
]

defineEmits<{
    (e: "open-file-manager"): void
}>()

</script>

<template>
    <SettingSection v-if="!!settingStorage" title="存储位置" padded>
        <StorageBox v-model:storage-path="settingStorage.storagePath"/>
    </SettingSection>
    <SettingSection v-if="!!settingStorage" title="缩略图" description="此后新导入和手动重新生成的缩略图、示意图使用此格式。已有文件不会自动转换。">
        <SettingRow title="生成格式">
            <template #control>
                <Select :items="thumbnailFormatItems" v-model:value="settingStorage.thumbnailFormat"/>
            </template>
        </SettingRow>
    </SettingSection>
    <SettingSection title="文件管理" description="按归档区块查看当前保存的文件。">
        <SettingRow title="浏览存储文件">
            <template #control>
                <Button icon="archive" @click="$emit('open-file-manager')">打开文件管理</Button>
            </template>
        </SettingRow>
    </SettingSection>
    <CacheBox/>
    <template v-if="!!settingStorage">
        <SettingSection title="归档区块" description="归档中的文件按顺序打包存储。可以调整新生成的归档包的文件数量和容量上限。">
            <SettingRow title="区块文件数量上限">
                <template #control>
                    <div class="setting-control">
                        <NumberInput width="half" v-model:value="blockMaxCount" :min="5" :max="5000"/>
                        <span class="setting-unit">个</span>
                        <Button v-if="blockMaxCountSot" mode="filled" type="primary" icon="save" square @click="saveBlockMaxCount"/>
                    </div>
                </template>
            </SettingRow>
            <SettingRow title="区块文件容量上限">
                <template #control>
                    <div class="setting-control">
                        <NumberInput width="half" v-model:value="blockMaxSize" :min="10" :max="10000"/>
                        <span class="setting-unit">MiB</span>
                        <Button v-if="blockMaxSizeSot" mode="filled" type="primary" icon="save" square @click="saveBlockMaxSize"/>
                    </div>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection title="已删除">
            <SettingRow check description="「已删除」超过一定时间的项会被定期自动清理。">
                <template #title>
                    <CheckBox v-model:value="settingStorage.autoCleanTrashes">自动清理「已删除」项</CheckBox>
                </template>
            </SettingRow>
            <SettingRow v-if="settingStorage.autoCleanTrashes" indent title="自动清理期限">
                <template #control>
                    <div class="setting-control">
                        <NumberInput width="half" v-model:value="autoCleanTrashesIntervalDay" :min="1" :max="90"/>
                        <span class="setting-unit">天</span>
                        <Button v-if="autoCleanTrashesIntervalDaySot" mode="filled" type="primary" icon="save" square @click="saveAutoCleanTrashesIntervalDay"/>
                    </div>
                </template>
            </SettingRow>
        </SettingSection>
    </template>
</template>
