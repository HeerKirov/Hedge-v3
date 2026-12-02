import { onMounted, ref, watch } from "vue"
import { SimpleIllust } from "@/functions/http-client/api/illust"
import { useFetchHelper, usePostFetchHelper } from "@/functions/fetch"
import { Push } from "../context"

export interface FileEditor {
    /**
     * 打开执行格式转换面板。
     */
    convertFormat(illustIds: number[]): void
}

export type FileEditorProps = {
    type: "convertFormat"
    illustIds: number[]
}

export function useFileEditor(push: Push): FileEditor {
    return {
        convertFormat(illustIds) {
            push({
                type: "fileEditor",
                props: {type: "convertFormat", illustIds}
            })
        }
    }
}

const TARGET_EXTENSIONS = ["jpg", "webp"] as const
export type ConvertTargetExtension = typeof TARGET_EXTENSIONS[number]

export const targetExtensionItems: {value: ConvertTargetExtension, label: string}[] = [
    {value: "jpg", label: "JPEG"},
    {value: "webp", label: "WEBP"}
]

function canConvert(extension: string, target: ConvertTargetExtension): boolean {
    const ext = extension.toLowerCase()
    if(target === "jpg") return ext === "png" || ext === "webp"
    return ext === "png" || ext === "jpg" || ext === "jpeg"
}

export function useConvertFormat(data: FileEditorProps, close: () => void) {
    const fetchImageSituation = useFetchHelper(client => client.illustUtil.getImageSituation)
    const fetchConvertFormat = usePostFetchHelper(client => client.fileUtil.convertFormat)

    const state = ref<"LOADING" | "CHECK" | "FETCHING" | "COMPLETE">("LOADING")
    const targetExtension = ref<ConvertTargetExtension>("jpg")
    const source = ref<SimpleIllust[]>([])
    const illusts = ref<(SimpleIllust & {state: "CHECK" | "FETCHING" | "COMPLETE"})[]>([])

    const applyFilter = () => {
        illusts.value = source.value
            .filter(i => canConvert(i.filePath.extension, targetExtension.value))
            .map(i => ({id: i.id, filePath: i.filePath, state: "CHECK"}))
    }

    onMounted(async () => {
        const result = await fetchImageSituation(data.illustIds)
        if(result) {
            source.value = result
            applyFilter()
            state.value = "CHECK"
        }
    })

    watch(targetExtension, () => {
        if(state.value === "CHECK") applyFilter()
    })

    const submit = async () => {
        if(state.value === "CHECK") {
            state.value = "FETCHING"
            for(const illust of illusts.value) {
                illust.state = "FETCHING"
                await fetchConvertFormat({illustId: illust.id, targetExtension: targetExtension.value})
                illust.state = "COMPLETE"
            }
            state.value = "COMPLETE"
        }else if(state.value === "COMPLETE") {
            close()
        }
    }

    return {state, targetExtension, illusts, submit}
}
