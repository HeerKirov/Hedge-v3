<script setup lang="ts">
import { installDialogService, GlobalDialog } from "@/components-module/dialog"
import { installCalloutService, GlobalCallout } from "@/components-module/callout"
import { ServerStatScreen } from "@/components-module/common"
import { installBrowserView } from "@/modules/browser"
import { installHomepageState } from "@/services/main/homepage"
import { installImportService } from "@/services/main/import"
import { installPanelState } from "@/services/base/panel-state"
import { installGesture } from "@/modules/gesture"
import ImportDialog from "./Import/ImportDialog.vue"
import MainRootView from "./MainRootView.vue"
import routes from "./routes"

const browserView = installBrowserView(routes)
installGesture({browserView})
installDialogService()
installCalloutService()
installHomepageState()
installImportService()
installPanelState()

</script>

<template>
    <MainRootView/>
    <GlobalDialog/>
    <GlobalCallout/>
    <ServerStatScreen/>
    <ImportDialog/>
</template>
