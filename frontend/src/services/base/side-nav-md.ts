import { ComponentOptions, Ref, computed, ref, shallowRef, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { isBrowserEnvironment, useParam } from "@/modules/browser"
import { arrays } from "@/utils/primitives"

/**
 * Markdown文档组织服务，兼侧边导航菜单栏功能。提供一组markdown文档的导入和地址，它自动生成菜单项和组件。
 */
export interface MarkdownDocument {
    menuItems: DocumentScopeItem[]
    menuSelected: Ref<string | undefined>
    component: Ref<ComponentOptions | null>
    title: Ref<string | null>
}

export interface MarkdownDocumentOptions {
    routeName: string
    documentDir: string
    default: string
    documents: DocumentScopeItem[]
}

interface DocumentScopeItem {
    scopeName: string
    label: string
    documents: DocumentPrimaryItem[]
}

interface DocumentPrimaryItem {
    id: string
    title: string
    icon: string
    component(): Promise<ComponentOptions>
}

export function useMarkdownDocument(options: MarkdownDocumentOptions): MarkdownDocument {
    const innerMenuSelected = ref<string>(options.default)
    const title = ref<string | null>(null)
    const component = shallowRef<ComponentOptions | null>(null)
    const docMappingCache = arrays.toTupleMap(options.documents.flatMap(it => it.documents), doc => [doc.id, doc])

    const loadDocument = async (location: string) => {
        const doc = docMappingCache[location] ?? docMappingCache[options.default]
        if(doc === undefined) return
        component.value = (await doc.component()).default
        title.value = doc.title
        innerMenuSelected.value = doc.id
    }

    if(isBrowserEnvironment()) {
        const md = useParam<string>("md", options.default)

        const menuSelected = computed({
            get: () => innerMenuSelected.value,
            set(selected) {
                if(selected !== undefined && selected !== md.value) {
                    md.value = selected
                }
            }
        })

        watch(md, location => {
            loadDocument(location).finally()
        }, {immediate: true})

        return {menuSelected, component, title, menuItems: options.documents}
    }

    const route = useRoute()
    const router = useRouter()

    const menuSelected = computed({
        get: () => innerMenuSelected.value,
        set(selected) {
            if(selected !== undefined) {
                router.push({name: options.routeName, query: {md: selected}}).finally()
            }
        }
    })

    watch(() => route.query["md"], async query => {
        if(query === null || query === undefined) {
            router.replace({name: options.routeName, query: {md: options.default}}).finally()
            return
        }

        const location = typeof query === "string" ? query : query[0]!
        await loadDocument(location)
    }, {immediate: true})

    return {menuSelected, component, title, menuItems: options.documents}
}
