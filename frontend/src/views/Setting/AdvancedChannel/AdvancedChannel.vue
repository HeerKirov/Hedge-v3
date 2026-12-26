<script setup lang="ts">
import { computed, ref } from "vue"
import { Button, Icon } from "@/components/universal"
import { Input, SelectList } from "@/components/form"
import { useSettingChannel } from "@/services/setting"
import { SettingPage, SettingSection } from "../layout"

const { channels, currentChannel, defaultChannel, toggle } = useSettingChannel()

const selectItems = computed(() => channels.value.map(channel => ({label: channel, value: channel})).concat({label: "新频道…", value: "<new>"}))

const selectedItem = ref<string>()

const restart = () => toggle(selectedItem.value!)

const setDefault = () => defaultChannel.value = selectedItem.value!

const restartByNew = () => toggle(newChannelNameText.value)

const newChannelNameText = ref("")

</script>

<template>
    <SettingPage>
        <SettingSection title="当前频道" padded>
            <div class="setting-status">
                <div class="setting-status-title has-text-success">
                    <Icon icon="coins"/>当前频道：<code>{{currentChannel}}</code>
                </div>
                <p>频道是Hedge实行数据隔离的高级功能。以不同频道启动时，可以访问不同的数据、设置，与其他频道互不可见、完全隔离。</p>
                <p>要切换频道，可以：</p>
                <p>1. 在频道列表选择一个频道，并以此频道的身份重新启动。</p>
                <p>2. 在频道列表选择一个频道，将其设置为默认频道。此后当Hedge启动时，会以此默认频道的身份启动。</p>
                <div class="setting-status-meta">
                    <span><Icon class="mr-1" icon="circle"/>默认频道: <code>{{defaultChannel}}</code></span>
                </div>
            </div>
        </SettingSection>
        <SettingSection title="频道列表" padded>
            <div class="setting-split">
                <div class="setting-split-list">
                    <SelectList :items="selectItems" v-model:value="selectedItem"/>
                </div>
                <div class="setting-split-detail">
                    <div v-if="selectedItem !== undefined" class="setting-detail-card">
                        <template v-if="selectedItem === '<new>'">
                            <p class="mb-2">使用新频道</p>
                            <div class="setting-control">
                                <Input placeholder="频道名" v-model:value="newChannelNameText"/>
                                <Button mode="light" type="success" icon="reply" @click="restartByNew">保存，并以此频道的身份重新启动</Button>
                            </div>
                            <p class="secondary-text mt-2">以新频道的身份启动并完成初始化后，它将被保存下来。</p>
                        </template>
                        <template v-else>
                            <p class="mb-4">频道：<code>{{selectedItem}}</code></p>
                            <div class="setting-status-actions">
                                <Button v-if="currentChannel === selectedItem" mode="filled" type="success" icon="reply" disabled>当前频道</Button>
                                <Button v-else mode="light" type="success" icon="reply" @click="restart">以此频道的身份重新启动</Button>
                                <Button v-if="defaultChannel === selectedItem" mode="filled" type="primary" icon="circle" disabled>默认频道</Button>
                                <Button v-else mode="light" type="primary" icon="circle" @click="setDefault">设为默认频道</Button>
                            </div>
                        </template>
                    </div>
                    <div v-else class="setting-empty is-plain">选择一项以查看详情</div>
                </div>
            </div>
        </SettingSection>
    </SettingPage>
</template>
