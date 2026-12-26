<script setup lang="ts">
import { ref, watch } from "vue"
import { Button, Icon } from "@/components/universal"
import { Input } from "@/components/form"
import { remoteIpcClient } from "@/functions/ipc-client"
import { useSettingAuth, useSettingConnectionInfo, useSettingServer } from "@/services/setting"
import { useMessageBox } from "@/modules/message-box"
import { usePropertySot } from "@/utils/forms"
import { computedMutable, toRefNullable } from "@/utils/reactivity"
import { PortType, validatePort } from "@/utils/validation"
import { sleep } from "@/utils/process"
import { SettingPage, SettingSection, SettingRow } from "../layout"
import LogViewer from "./LogViewer.vue"

const message = useMessageBox()
const { data: authSetting } = useSettingAuth()
const { data: serverSetting } = useSettingServer()

const { connectionInfo, connectionStatus } = useSettingConnectionInfo()

const [port, portSotFlag, savePort] = usePropertySot(toRefNullable(serverSetting, "port"))

const [token, tokenSotFlag, saveToken] = usePropertySot(toRefNullable(serverSetting, "token"))

const remoteForm = computedMutable(() => ({
    host: authSetting.value?.remote?.host ?? "",
    token: authSetting.value?.remote?.token ?? "",
    changed: false
}))

const updateRemoteHost = (v: string) => {
    remoteForm.value.host = v
    remoteForm.value.changed = true
}

const updateRemoteToken = (v: string) => {
    remoteForm.value.token = v
    remoteForm.value.changed = true
}

const saveRemote = async () => {
    const err = await requestForConnectTest()
    if(err) {
        message.showOkMessage("error", "联通测试未成功。", err)
    }else if(authSetting.value) {
        authSetting.value.remote = {host: remoteForm.value.host, token: remoteForm.value.token}
        message.showOkMessage("prompt", "新的连接地址已保存。", "请重新启动应用程序以应用新的连接。")
    }
}

const requestForConnectTest = async(): Promise<undefined | string> => {
    try {
        const res = await fetch(`http://${remoteForm.value.host}/app/health`, {
            headers: {
                "Authorization": `Bearer ${remoteForm.value.token}`,
                "Content-Type": "application/json"
            }
        })
        if(res.ok) {
            return undefined
        }else{
            const json = await res.json()
            return json.message
        }
    }catch(e) {
        return e!.toString()
    }
}

const portType = ref<PortType>("AUTO")

watch(port, async (v, _, onInvalidate) => {
    let validate = true
    onInvalidate(() => validate = false)
    await sleep(500)
    if(validate) {
        portType.value = validatePort(v ?? "")
    }
})

const logOpened = ref(false)

const restart = async () => {
    if(await message.showYesNoMessage("warn", "将会关闭核心服务，并等待它自动拉起。")) {
        remoteIpcClient.app.serverForceStop()
    }
}

const portDescription = () => {
    if(portType.value === "AUTO") return "由Hedge自动搜索可用的端口。"
    if(portType.value === "RANGE") return "在指定的范围中搜索可用的端口。"
    if(portType.value === "ERROR") return "无效的端口参数。请使用逗号和短横线描述简单的端口或端口范围。"
    return `使用端口 :${portType.value}。`
}

</script>

<template>
    <SettingPage>
        <SettingSection title="运行状态" padded>
            <div class="setting-status">
                <div v-if="authSetting?.mode === 'remote' && connectionStatus === 'OPEN'" class="setting-status-title has-text-primary">
                    <Icon icon="server"/>已连接到远程核心服务
                </div>
                <div v-else-if="connectionStatus === 'OPEN'" class="setting-status-title has-text-success">
                    <Icon icon="server"/>核心服务正在运行
                </div>
                <div v-else-if="connectionStatus === 'CONNECTING'" class="setting-status-title has-text-secondary">
                    <Icon icon="server"/>核心服务正在启动……
                </div>
                <div v-else-if="connectionStatus === 'CLOSE'" class="setting-status-title">
                    <Icon icon="server"/>核心服务已关闭
                </div>
                <div v-else-if="connectionStatus === 'FAILED'" class="setting-status-title has-text-danger">
                    <Icon icon="server"/>核心服务发生错误
                </div>
                <p>核心服务是一项独立的进程，承载应用程序的所有主要功能。除App外，还可为CLI、浏览器扩展等提供支持。</p>
                <template v-if="authSetting?.mode === 'remote'">
                    <p>当前正在使用远程部署的核心服务。</p>
                    <div v-if="!!connectionInfo" class="setting-status-meta">
                        <span><Icon class="mr-1" icon="globe"/>Host <code>{{authSetting.remote?.host}}</code></span>
                    </div>
                    <div class="setting-status-actions">
                        <Button icon="file-waveform" @click="logOpened = true">查看核心服务日志</Button>
                    </div>
                </template>
                <template v-else>
                    <p>Hedge会自行管理核心服务，通常不必关心这个进程。</p>
                    <div v-if="!!connectionInfo" class="setting-status-meta">
                        <span><Icon class="mr-1" icon="bullseye"/>PID <code>{{connectionInfo.pid}}</code></span>
                        <span><Icon class="mr-1" icon="ethernet"/>端口 <code>:{{connectionInfo.port}}</code></span>
                        <span><Icon class="mr-1" icon="business-time"/>已运行时长 <code>{{connectionInfo.runningTime}}</code></span>
                    </div>
                    <div class="setting-status-actions">
                        <Button icon="file-waveform" @click="logOpened = true">查看核心服务日志</Button>
                        <Button icon="power-off" @click="restart">重新启动</Button>
                    </div>
                </template>
            </div>
        </SettingSection>
        <SettingSection v-if="authSetting?.mode === 'remote'" title="连接参数">
            <SettingRow title="连接地址">
                <template #control>
                    <Input :value="remoteForm.host" @update:value="updateRemoteHost" width="large" placeholder="localhost:9000"/>
                </template>
            </SettingRow>
            <SettingRow title="连接Token">
                <template #control>
                    <Input :value="remoteForm.token" @update:value="updateRemoteToken" width="large" placeholder="XXX"/>
                </template>
            </SettingRow>
            <SettingRow v-if="remoteForm.changed">
                <template #control>
                    <Button mode="filled" type="primary" icon="save" @click="saveRemote">测试连接并保存</Button>
                </template>
            </SettingRow>
        </SettingSection>
        <SettingSection v-else title="服务参数">
            <SettingRow title="建议的端口" :description="portDescription()">
                <template #control>
                    <div class="setting-control">
                        <Input v-model:value="port" width="large" placeholder="例如: 9000, 9090-9099" update-on-input/>
                        <Button v-if="portSotFlag" mode="light" type="primary" square icon="save" @click="savePort"/>
                    </div>
                </template>
            </SettingRow>
            <SettingRow title="固定Token" description="使用固定Token可方便地在其他位置使用核心服务。">
                <template #control>
                    <div class="setting-control">
                        <Input v-model:value="token" width="large" placeholder="任意字符串" update-on-input/>
                        <Button v-if="tokenSotFlag" mode="light" type="primary" square icon="save" @click="saveToken"/>
                    </div>
                </template>
            </SettingRow>
        </SettingSection>
        <LogViewer v-if="logOpened" :mode="authSetting?.mode" @close="logOpened = false"/>
    </SettingPage>
</template>
