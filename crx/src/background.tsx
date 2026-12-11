import { initialize, reconcile, reconcileAutomatic } from "@/functions/setting"
import { setServerConnectedListener } from "@/functions/server/impl"
import { receiveMessage } from "@/services/messages"
import { determiningFilename } from "@/services/downloads"
import { notificationButtonClicked } from "@/services/notification"
import { contextMenuClicked, initializeContextMenu } from "@/services/context-menu"

chrome.storage.session.setAccessLevel({accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS"}).finally()

setServerConnectedListener(reconcileAutomatic)

chrome.runtime.onInstalled.addListener(initialize)

chrome.runtime.onStartup.addListener(() => { void reconcile() })

chrome.runtime.onInstalled.addListener(initializeContextMenu)

chrome.runtime.onMessage.addListener(receiveMessage)

chrome.notifications.onButtonClicked.addListener(notificationButtonClicked)

chrome.downloads.onDeterminingFilename.addListener(determiningFilename)

chrome.contextMenus.onClicked.addListener(contextMenuClicked)
