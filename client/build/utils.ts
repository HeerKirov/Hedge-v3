import fs from "fs"
import path from "path"
import child from "child_process"
import { PackageJson } from "type-fest"

export function writePackageFile(packageConfig: PackageJson, merge: Partial<PackageJson> | undefined, dest: string) {
    if(merge) {
        const json = {...packageConfig, ...merge}
        const s = JSON.stringify(json)
        fs.writeFileSync(dest, s)
    }else{
        const s = JSON.stringify(packageConfig)
        fs.writeFileSync(dest, s)
    }
}

export function copyDependencies(src: string, dest: string, dependencies: string[]) {
    for(const dependency of dependencies) {
        const SRC_DIR = path.join(src, dependency)
        const TARGET_DIR = path.join(dest, dependency)
        if(fs.existsSync(SRC_DIR)) {
            if(!fs.existsSync(TARGET_DIR)) {
                fs.cpSync(SRC_DIR, TARGET_DIR, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true })
                const pkg = JSON.parse(fs.readFileSync(path.join(SRC_DIR, "package.json"), {encoding: "utf8"}))
                const subDeps = pkg["dependencies"] ? Object.keys(pkg["dependencies"]) : null
                if(subDeps && subDeps.length > 0) {
                    copyDependencies(src, dest, subDeps)
                }
            }
        }else{
            console.warn(`[copyDependencies] '${dependency}' not found in node_modules.`)
        }
    }
}

export function renderPListTemplate(templateFile: string, dest: string, dict: Record<string, string>): void {
    const buf = fs.readFileSync(templateFile)
    let s = buf.toString("utf-8")
    for(const [key, value] of Object.entries(dict)) {
        s = s.replaceAll(`{${key}}`, value)
    }
    fs.writeFileSync(dest, s)
}

const MACH_O_MAGICS = new Set([0xFEEDFACE, 0xFEEDFACF, 0xCAFEBABE, 0xCAFEBABF, 0xCEFAEDFE, 0xCFFAEDFE])

/**
 * 组装过程会改掉可执行文件名和 Info.plist，原签名随之失效。
 * macOS 按签名身份记录局域网授权，失效签名会导致授权开关无法对上真正启动的进程。
 * 这里在打包完成后由内向外重新签名：默认 ad-hoc（CODESIGN_IDENTITY 未设置或为 "-"）。
 * 指定本机已安装的代码签名证书时，会加上 hardened runtime 和时间戳。
 */
export function signMacApp(appPath: string) {
    const identity = process.env.CODESIGN_IDENTITY?.trim() || "-"
    const entitlements = path.join("build", "resources", "entitlements.mac.plist")
    if(!fs.existsSync(entitlements)) {
        throw new Error(`Missing entitlements file: ${entitlements}`)
    }

    removeAppleDetritus(appPath)
    run("xattr", ["-cr", appPath])
    signTree(appPath, identity, path.resolve(entitlements))
    run("codesign", ["--verify", "--deep", "--strict", "--verbose=2", appPath])
    console.log(`[sign] ${appPath} signed (${identity === "-" ? "ad-hoc" : identity}).`)
}

function signTree(target: string, identity: string, entitlements: string) {
    const stat = fs.lstatSync(target)
    if(stat.isSymbolicLink()) return

    if(stat.isDirectory()) {
        for(const name of fs.readdirSync(target)) {
            signTree(path.join(target, name), identity, entitlements)
        }
        if(isBundle(path.basename(target))) {
            codesign(target, identity, target.endsWith(".app") ? entitlements : null)
        }
        return
    }

    if(stat.isFile() && isMachO(target)) {
        codesign(target, identity, null)
    }
}

function codesign(target: string, identity: string, entitlements: string | null) {
    const args = ["--force", "--sign", identity]
    if(identity !== "-") {
        args.push("--timestamp", "--options", "runtime")
    }
    if(entitlements) {
        args.push("--entitlements", entitlements)
    }
    args.push(target)
    run("codesign", args)
}

function isBundle(name: string): boolean {
    return name.endsWith(".app") || name.endsWith(".framework") || name.endsWith(".xpc")
}

function isMachO(filePath: string): boolean {
    let fd: number | null = null
    try {
        fd = fs.openSync(filePath, "r")
        const buf = Buffer.alloc(4)
        const n = fs.readSync(fd, buf, 0, 4, 0)
        if(n < 4) return false
        return MACH_O_MAGICS.has(buf.readUInt32BE(0))
    } catch {
        return false
    } finally {
        if(fd !== null) fs.closeSync(fd)
    }
}

function removeAppleDetritus(root: string) {
    const stack = [root]
    while(stack.length > 0) {
        const dir = stack.pop()!
        for(const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            if(entry.isSymbolicLink()) continue
            const target = path.join(dir, entry.name)
            if(entry.isDirectory()) {
                stack.push(target)
            }else if(entry.name.startsWith("._") || entry.name === ".DS_Store") {
                fs.rmSync(target)
            }
        }
    }
}

function run(command: string, args: string[]) {
    const result = child.spawnSync(command, args, { stdio: "inherit" })
    if(result.error) throw result.error
    if(result.status !== 0) {
        throw new Error(`${command} exited with status ${result.status}: ${args.join(" ")}`)
    }
}

export function getServerVersion(): Promise<string | null> {
    return new Promise((resolve, reject) => {
        child.exec(`.${path.sep}gradlew printVersion -q`, {cwd: `..${path.sep}server`}, (err, stdout) => {
            if(err) {
                reject(err)
            }else if(stdout.trim()) {
                resolve(stdout.trim())
            }else{
                resolve(null)
            }
        })
    })
}

