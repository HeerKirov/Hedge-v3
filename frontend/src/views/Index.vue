<script setup lang="ts">
import { computed, watch } from "vue"
import { useRouter } from "vue-router"
import { Icon } from "@/components/universal"
import { useAppState, useServerStatus } from "@/functions/app"

const router = useRouter()
const { state } = useAppState()
const serverStatus = useServerStatus()

const loading = computed(() => state.value === "LOADING" || state.value === "LOADING_RESOURCE" || state.value === "LOADING_SERVER")
const failed = computed(() => state.value === "SERVER_FAILED" || (state.value === "LOADING_SERVER" && serverStatus.value.connectionStatus === "FAILED"))

watch(state, async () => {
    if(state.value === "NOT_INITIALIZED") {
        //如果处于未初始化的状态，跳转到init
        await router.push({name: "Init"})
    }else if(state.value === "NOT_LOGIN") {
        //如果处于未登录的状态，跳转到login
        await router.push({name: "Login"})
    }else if(state.value === "READY") {
        await router.push({name: "Main", query: router.currentRoute.value.query})
    }
}, {immediate: true})

const loadingMessage: Record<string, string> = {
    "LOADING_RESOURCE": "正在更新…"
}

</script>

<template>
    <div v-if="failed" class="fixed center has-text-centered px-6">
        <p class="is-font-size-large"><b>无法连接到核心服务</b></p>
        <p class="mt-2">请检查核心服务是否已启动，或重启应用程序后再试。</p>
    </div>
    <div v-else-if="loading" class="fixed center has-text-centered">
        <Icon icon="circle-notch" size="3x" spin/>
    </div>
    <p v-if="loading && !failed" class="fixed bottom mb-4">{{loadingMessage[state] ?? ""}}</p>
</template>
