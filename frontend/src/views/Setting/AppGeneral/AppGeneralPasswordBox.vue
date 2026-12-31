<script setup lang="ts">
import { ref } from "vue"
import { Icon, Button } from "@/components/universal"
import { Input } from "@/components/form"
import { SettingRow } from "../layout"

defineProps<{
    hasPassword: boolean
}>()

const emit = defineEmits<{
    (e: "update:password", value: string | null): void
}>()

const status = ref<"normal" | "set" | "remove">("normal")

const passwordText = ref("")

const setPassword = () => {
    if(passwordText.value.trim() === "") {
        status.value = "remove"
    }else{
        emit("update:password", passwordText.value.trim())
        status.value = "normal"
        passwordText.value = ""
    }
}

const removePassword = () => {
    emit("update:password", null)
    status.value = "normal"
}

</script>

<template>
    <SettingRow v-if="status === 'normal'">
        <template #title>
            <span v-if="hasPassword" class="setting-inline has-text-success">
                <Icon icon="lock"/>已设置登录口令
            </span>
            <span v-else class="setting-inline">
                <Icon icon="lock-open"/>未设置登录口令
            </span>
        </template>
        <template #control>
            <div class="setting-control">
                <template v-if="hasPassword">
                    <Button @click="status = 'set'">修改口令</Button>
                    <Button type="danger" @click="status = 'remove'">移除口令</Button>
                </template>
                <Button v-else @click="status = 'set'">设置口令</Button>
            </div>
        </template>
    </SettingRow>
    <SettingRow v-else-if="status === 'set'" stack>
        <template #title>设置登录口令</template>
        <template #control>
            <div class="setting-control">
                <Input v-model:value="passwordText" placeholder="新口令" width="large"/>
                <Button mode="light" type="primary" @click="setPassword">保存</Button>
                <Button @click="status = 'normal'">取消</Button>
            </div>
        </template>
    </SettingRow>
    <SettingRow v-else title="确定要移除口令吗？" description="移除口令后，启动App不再需要登录认证。">
        <template #control>
            <div class="setting-control">
                <Button mode="light" type="danger" @click="removePassword">确定</Button>
                <Button @click="status = 'normal'">取消</Button>
            </div>
        </template>
    </SettingRow>
</template>
