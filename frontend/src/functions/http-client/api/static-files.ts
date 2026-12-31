import emptyFile from "@/assets/empty-file.svg"
import { strings } from "@/utils/primitives"
import { HttpInstance } from ".."


export interface StaticFiles {
    assetsUrl(filepath: string | null | undefined): string
}

export function createStaticFiles(http: HttpInstance): StaticFiles {
    return {
        assetsUrl(filepath: string | null | undefined): string {
            if(filepath) {
                const baseUrl = http.baseUrl()
                const url = baseUrl ? strings.pathJoin(baseUrl, "archives", filepath) : strings.pathJoin("archives", filepath)
                const token = http.token()
                return token ? `${url}?access_token=${encodeURIComponent(token)}` : url
            }else{
                return emptyFile
            }
        }
    }
}