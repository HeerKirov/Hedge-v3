<script setup lang="ts">
import { computed } from "vue"
import { Icon } from "@/components/universal"
import { useSettingSite } from "@/services/setting"
import { computedMutable } from "@/utils/reactivity"
import { SITE_ICONS } from "@/constants/site"
import { SettingPage, SettingSection } from "../layout"
import Editor from "./Editor.vue"
import Creator from "./Creator.vue"

const { data: sites } = useSettingSite()

const selectItems = computed(() => sites.value?.map(site => ({label: site.title, value: site.name})))

const selectedItem = computedMutable<string | undefined>(o => {
    if((o !== undefined && sites.value?.find(i => i.name === o) !== undefined) || (o === "<new>")) {
        return o
    }
    return undefined
})
const selectedIndex = computed(() => selectedItem.value && sites.value && selectedItem.value !== "<new>" ? sites.value.findIndex(i => i.name === selectedItem.value) : null)

const created = async (name: string) => {
    selectedItem.value = name
}

</script>

<template>
    <SettingPage>
        <div class="setting-split setting-split-fill">
            <div class="setting-split-list">
                <div class="setting-nav-panel">
                    <div class="setting-nav-header">
                        <h2 class="setting-nav-title">来源站点</h2>
                        <a :class="['setting-nav-action', selectedItem === '<new>' ? 'is-muted' : undefined]" @click="selectedItem = '<new>'"><Icon icon="plus"/>添加站点</a>
                    </div>
                    <div class="setting-nav-list">
                        <button v-for="item in selectItems" :key="item.value"
                                type="button"
                                :class="['setting-nav-item', selectedItem === item.value ? 'is-selected' : undefined]"
                                @click="selectedItem = item.value">
                            <img v-if="SITE_ICONS[item.value]" :src="SITE_ICONS[item.value]" alt=""/>
                            <Icon v-else icon="file-invoice"/>
                            <span>{{item.label}}</span>
                        </button>
                    </div>
                </div>
            </div>
            <div class="setting-split-detail">
                <SettingSection v-if="selectedItem !== undefined && selectedItem !== '<new>'" padded>
                    <Editor :name="selectedItem" :ordinal="selectedIndex!" @close="selectedItem = undefined"/>
                </SettingSection>
                <SettingSection v-else-if="selectedItem === '<new>'" padded>
                    <Creator @created="created"/>
                </SettingSection>
                <div v-else class="setting-empty">选择一项以查看详情</div>
            </div>
        </div>
    </SettingPage>
</template>
