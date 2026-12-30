import { UsefulColors } from "@/constants/ui"
import { datetime, LocalDate, LocalDateTime, date } from "@/utils/datetime"
import { HttpInstance, Response } from ".."
import { SimpleIllust } from "./illust"
import { TopicType } from "./topic"
import { AuthorType } from "./author"
import { FilePath } from "./all"

export function createHomepageEndpoint(http: HttpInstance): HomepageEndpoint {
    return {
        homepage: http.createQueryRequest("/api/homepage", "GET", {
            parseResponse: mapToHomepageRes
        }),
        state: http.createRequest("/api/homepage/state", "GET", {
            parseResponse: mapToHomepageState
        }),
        backgroundTasks: http.createRequest("/api/homepage/background-tasks", "GET"),
        cleanCompletedBackgroundTasks: http.createRequest("/api/homepage/background-tasks/clean", "POST"),
        backgroundTaskErrors: http.createRequest("/api/homepage/background-tasks/errors", "GET", {
            parseResponse: mapToBackgroundTaskErrorList
        }),
        cleanBackgroundTaskErrors: http.createQueryRequest("/api/homepage/background-tasks/errors/clean", "POST", {
            parseQuery: (query?: {type?: BackgroundTaskType}) => query?.type ? {type: query.type} : {}
        }),
        resetHomepage: http.createRequest("/api/homepage/reset", "POST"),
    }
}

function mapToHomepageRes(data: any): HomepageRes {
    return {
        ...data,
        date: date.of(<string>data["date"]),
        page: <number>data["page"],
        illusts: (<any[]>data["illusts"]).map(data => ({
            id: <number>data["id"],
            filePath: <FilePath>data["filePath"],
            partitionTime: date.of(<string>data["partitionTime"])
        }))
    }
}

function mapToHomepageState(data: any): HomepageState {
    return {
        ...data,
        today: date.of(<string>data["today"])
    }
}

export interface HomepageEndpoint {
    /**
     * 获得主页信息。
     */
    homepage(filter: {page: number}): Promise<Response<HomepageRes>>
    /**
     * 查看主要状态类信息。
     */
    state(): Promise<Response<HomepageState>>
    /**
     * 查看后台任务信息。
     */
    backgroundTasks(): Promise<Response<BackgroundTask[]>>
    /**
     * 清理已完成的后台任务项，将其从列表中移除。
     */
    cleanCompletedBackgroundTasks(): Promise<Response<undefined>>
    /**
     * 查询后台任务累积错误。
     */
    backgroundTaskErrors(): Promise<Response<BackgroundTaskErrorList>>
    /**
     * 清除后台任务错误。给出 type 时只清除该类型。
     */
    cleanBackgroundTaskErrors(query?: {type?: BackgroundTaskType}): Promise<Response<undefined>>
    /**
     * 重设主页内容。
     */
    resetHomepage(): Promise<Response<undefined>>
}

export type BackgroundTaskType
    = "FILE_ARCHIVE"
    | "FILE_GENERATE"
    | "FILE_MAINTENANCE"
    | "FIND_SIMILARITY"
    | "EXPORT_ILLUST_METADATA"
    | "EXPORT_BOOK_METADATA"
    | "EXPORT_ILLUST_BOOK_RELATION"
    | "EXPORT_ILLUST_FOLDER_RELATION"

interface HomepageState {
    today: LocalDate
    importImageCount: number
    importImageErrorCount: number
    findSimilarCount: number
    stagingPostCount: number
}

export type HomepageRes = {
    date: LocalDate
    page: number
    illusts: SampledIllust[]
} & ({extraType: "TOPIC", extras: ExtraTopic[]} | {extraType: "AUTHOR", extras: ExtraAuthor[]} | {extraType: "BOOK", extras: ExtraBook[]})

export interface BackgroundTask {
    type: BackgroundTaskType
    currentValue: number
    maxValue: number
}

export interface BackgroundTaskError {
    id: number
    type: BackgroundTaskType
    time: LocalDateTime
    target: string
    message: string
    unread: boolean
}

export interface BackgroundTaskErrorList {
    unreadCount: number
    totalCount: number
    errors: BackgroundTaskError[]
}

function mapToBackgroundTaskErrorList(data: any): BackgroundTaskErrorList {
    return {
        unreadCount: <number>data["unreadCount"],
        totalCount: <number>data["totalCount"],
        errors: (<any[]>data["errors"]).map(item => ({
            id: <number>item["id"],
            type: <BackgroundTaskType>item["type"],
            time: datetime.of(<string>item["time"]),
            target: <string>item["target"],
            message: <string>item["message"],
            unread: <boolean>item["unread"],
        }))
    }
}

interface ExtraTopic {
    id: number
    name: string
    type: TopicType
    color: UsefulColors | null
    images: SimpleIllust[]
}

interface ExtraAuthor {
    id: number
    name: string
    type: AuthorType
    color: UsefulColors | null
    images: SimpleIllust[]
}

interface ExtraBook {
    id: number
    title: string
    filePath: FilePath | null
    favorite: boolean
    imageCount: number
}

interface SampledIllust extends SimpleIllust {
    partitionTime: LocalDate
}
