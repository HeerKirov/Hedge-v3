import { Dirent, Mode, Stats } from "fs"
import nodeFsPromises from "fs/promises"
import compressing, { sourceType } from "compressing"

export async function writeFile<T>(file: string, data: T): Promise<void> {
    const temp = `${file}.tmp`
    await nodeFsPromises.writeFile(temp, JSON.stringify(data), {encoding: "utf-8"})
    try {
        await nodeFsPromises.rename(temp, file)
    }catch (e) {
        //Windows 不能直接覆盖已有文件，先删再替换。
        await nodeFsPromises.rm(file, {force: true})
        await nodeFsPromises.rename(temp, file)
    }
}

export async function readFile<T>(file: string): Promise<T | null> {
    const data = await readFileText(file)
    return data != null ? JSON.parse(data) as T : null
}

export async function readFileText(file: string): Promise<string | null> {
    if(!await existsFile(file)) {
        return null
    }
    return await nodeFsPromises.readFile(file, {encoding: "utf-8"})
}

export async function existsFile(path: string): Promise<boolean> {
    try {
        await nodeFsPromises.access(path)
        return true
    }catch (e) {
        if(e instanceof Error && e.message.includes("ENOENT")) {
            return false
        }else{
            throw e
        }
    }
}

export async function statOrNull(path: string): Promise<Stats | null> {
    try {
        return await nodeFsPromises.stat(path)
    }catch (e) {
        if(e instanceof Error && e.message.includes("ENOENT")) {
            return null
        }else{
            throw e
        }
    }
}

export function readdir(dir: string): Promise<Dirent[]> {
    return nodeFsPromises.readdir(dir, {withFileTypes: true})
}

export async function mkdir(path: string): Promise<void> {
    if(await existsFile(path)) {
        return
    }
    await nodeFsPromises.mkdir(path, {recursive: true})
}

export async function rmdir(path: string): Promise<void> {
    if(!await existsFile(path)) {
        return
    }
    await nodeFsPromises.rm(path, {recursive: true, force: true})
}

export function unzip(src: sourceType, dest: string): Promise<void> {
    return compressing.zip.uncompress(src, dest)
}

export function rename(src: string, dest: string): Promise<void> {
    return nodeFsPromises.rename(src, dest)
}

export function chmod(dest: string, mode: Mode): Promise<void> {
    return nodeFsPromises.chmod(dest, mode)
}
