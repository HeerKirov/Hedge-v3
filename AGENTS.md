# Hedge v3

Hedge 是一个本地图库程序，面向高复杂度的元数据管理和组织结构，而不是开箱即用的轻量相册。平台为 macOS、Linux、Windows。仓库是一个多子项目单体仓库，各子项目独立开发，再组装成桌面应用。

用户可见文案、提交说明和更新日志使用简体中文。代码注释也以中文为主。沿用仓库里已有的领域词，不要另起一套英文叫法。

## 子项目

| 目录 | 角色 | 技术 | 版本文件 |
| --- | --- | --- | --- |
| `client` | Electron 壳。窗口、菜单、IPC、频道、本地/远程服务进程、文件缓存与文件监听 | Node >= 22.11、Electron、Vite、TypeScript | `client/package.json` |
| `frontend` | 界面。运行在客户端窗口里，通过 HTTP / WebSocket 访问服务端，通过 IPC 访问客户端 | Node >= 20.11、Vue 3、Vite、TypeScript、Sass | `frontend/package.json` |
| `server` | 核心服务。元数据、文件存储、查询、导入、相似项和后台任务 | Java 21、Kotlin、Gradle >= 8.6、Javalin、Ktorm、SQLite | `server/build.gradle.kts` 的 `version` |
| `crx` | Chrome 扩展（MV3）。在图源网站收集来源数据、重命名下载、提供侧边栏和书签工具 | Node >= 18.11、React、Vite | `crx/package.json` |
| `cli` | 命令行。启停服务、导入、批量套用元数据、拉取来源数据 | Rust stable >= 1.70 | `cli/Cargo.toml` |

`client`、`frontend`、`server` 是同一个应用程序，版本号保持一致。客户端打包时用 `server` 的 `./gradlew printVersion` 读取服务端版本。`crx` 和 `cli` 版本独立，可以落后于应用版本。

Node 子项目使用 yarn，不要改用 npm。各子项目在自己的目录里安装依赖和启动，仓库根目录没有统一的包管理。

## 运行

各子项目的安装命令见根目录 `README.md`，以及 `cli/README.md`、`crx/README.md`。开发时客户端通过 `.env.development.local` 决定前端和服务端从哪里来。同一侧只启用一种来源：服务端在资源包和 Host 里选一个，前端在编译目录和 dev URL 里选一个。

开发数据放在 `userdata.local`（`VITE_LOCAL_DATA_PATH`）。不要读写用户真实数据目录，也不要提交 `*.local`、`*.local.*`。

本地模式由客户端拉起并管理服务端进程，全部连接断开后服务端退出。远程模式把服务端独立部署，频道创建时选定连接方式，之后不能改。文件缓存和文件监听在客户端，两种模式都是这样。

### 服务端

需要调试服务端时，直接拼启动参数拉起。开发频道 `default` 的数据目录是 `userdata.local/appdata/channel/default/server`。客户端走 Host 模式时，token 固定是 `dev`，端口与 `VITE_SERVER_FROM_HOST` 一致。

```sh
./gradlew run --args="--dir ../userdata.local/appdata/channel/default/server --port 9000 --token dev --dev"
```

`--dir` 必填。`--dev` 让进程在没有连接时也不退出。直接对接客户端时还要给出 `--port` 和 `--token`。远程部署另加 `--remote`，此时端口和 token 也必填。

### 客户端接入服务端

不需要改服务端、只调试客户端时，启用 `VITE_SERVER_FROM_RESOURCE`，指向 `server/build/image.zip`。客户端会按这个资源包自己拉起服务端。

- 压缩包必须是服务端当前代码编译出来的。服务端有改动时先执行 `./gradlew clean jlink zip`。
- 资源包更新后，删掉 `userdata.local/server` 和 `userdata.local/version.lock` 再启动客户端。否则客户端会因为版本号相同，继续使用已经解压的旧运行时。不要删 `userdata.local/appdata`，那里是频道数据。

需要服务端一起调试，或者不想处理资源包更新时，改为启用 `VITE_SERVER_FROM_HOST`（例如 `localhost:9000`），并同时把服务端拉起来。此时客户端不再管理服务端进程。

### 客户端接入前端

要改前端时，启用 `VITE_FRONTEND_FROM_URL=http://localhost:5173`，并在 `frontend` 执行 `yarn dev`。

不涉及前端开发时，启用 `VITE_FRONTEND_FROM_FOLDER=../frontend/dist`，使用前端编译产物。前端有改动时先在 `frontend` 执行 `yarn build`。

客户端自身在 `client` 执行 `yarn dev`。`VITE_DEBUG_MODE=true` 时，上面的连接参数才生效。

### 打包

应用打包顺序：

1. `server`：`./gradlew clean jlink zip`，产物 `server/build/image.zip`。
2. `frontend`：`yarn build`，产物 `frontend/dist`。
3. `client`：`yarn package`，产物 `client/dist`。这个命令会先编译客户端，不必再单独执行 `yarn build`。

服务端有更新、远程环境也要换成这个版本时，再在 `server` 执行 `./build_remote_image.sh`。它按当前版本打 Linux jar，传到 `home-nas` 并在那里构建镜像。需要指定镜像标签时，把标签作为第一个参数。

远程 jar 也可以单独打：`./gradlew clean build`，跨平台加 `-PtargetPlatform`。通用镜像脚本在 `server/docker`。

## 领域词汇

这些词在界面、代码和更新日志里是同一套概念。

- **图像（Illust）**：图库的基本单位，一张图片或一段视频。集合在很多列表里和图像混排。
- **集合（Collection）**：少量关系紧密的图像组成的一组，例如差分、连环画。空集合会被删掉。集合与子项之间有属性推导。
- **画集（Book）**：大量成套图像的有序装订，例如本子、漫画。有独立标题和独立顺序，一张图在一个画集里只出现一次。
- **目录（Folder）**：用户自己的分类树。节点只负责组织，不能放图像。
- **关联组（Associate）**：把分属不同集合、又不适合合并的图像或集合关联起来。
- **元数据标签（Meta Tag）**：标签（Tag）、主题（Topic）、作者（Author）。标签有标签树、地址段、排序组和覆盖组；主题有版权方、作品、角色、节点。
- **来源（Source）**：站点、来源 ID、分页、页名，以及标题、描述、来源标签等来源数据。来源 ID 区分大小写。
- **Tagme**：标记某类元数据还没写完，等待编辑。
- **时间分区（Partition）** 与 **排序时间（Order Time）**：分区是引入日期；排序时间决定列表顺序，可以改。
- **暂存区（Staging Post）**、**已删除（Trash）**、**导入（Import）**、**相似项查找 / 快速查找（Find Similar）**、**HQL**：分别是临时收集、回收站、导入记录、查重与关联，以及图库查询语法。
- **检视（Inspect）**：在当前列表页查看原图，用侧栏网格或方向键切换。它取代了已经删除的 StackedView。
- **预览（Preview）**：更轻量的独立窗口，用来看原图。

主窗口从 1.0 起没有常驻左侧导航。结构是顶部标签栏、中间内容区、右侧面板轨。详情、导入、相似项、暂存区和后台任务在右侧面板。偏好设置、向导、便签在主窗口标签页里打开，偏好设置和向导是单例。

## 代码从哪里进

改功能前先找到对应层，不要在页面组件里直接写请求。

前端的目录和命名见 `frontend/LINT.md`。入口如下：

- 页面在 `frontend/src/views`。主界面路由在 `views/Main/routes.ts`，应用级路由在 `src/routes.ts`。
- 重型业务组件在 `components-module`（数据集、检视、预览、对话框）。轻量业务组件在 `components-business`。与业务无关的基础组件在 `components`。
- 页面状态在 `services`（`base`、`common`、`main`、`setting`）。HTTP、IPC、WebSocket 在 `functions`。全局能力（标签页、快捷键、手势、对话框）在 `modules`。
- 单文件组件使用 `<script setup lang="ts">`、HTML 模板和 `<style module lang="sass">`。

服务端：

- HTTP 路由在 `components/server/routes`，用例在 `functions/service`，领域操作在 `functions/manager`，可复用领域逻辑在 `functions/kit`。
- 表和实体在 `dao`、`model`，请求与响应在 `dto`。装配入口是 `application/Application.kt`。
- HQL 编译器在 `library/compiler`，有词法、语法、语义测试。除此之外仓库几乎没有自动化测试，界面改动需要实际跑起来看。
- 数据库结构变更新增 `resources/migrations` 脚本，并注册进 `components/database/Migrations.kt`。已发布的迁移脚本不要改写。设置项是 JSON，变更走 `components/appdata` 的迁移，不走 SQL。

客户端负责进程、窗口和本机文件，不实现图库业务。扩展和 CLI 各自维护一份访问服务端的客户端：`crx/src/functions/server`、`cli/src/module/api`。

一次行为跨子项目时，按子项目拆开改、拆开提交，但接口要一起想清楚：

- 服务端 API 变更，同步 `frontend/src/functions/http-client`。扩展或 CLI 用到同一接口时，再同步它们的客户端。
- IPC 在 `client/src/application/ipc/constants.ts` 和 `frontend/src/functions/ipc-client/constants.ts` 各有一份定义，两边一起改。
- 扩展站点脚本在 `crx/src/scripts/<site>`，清单在 `crx/manifest.config.ts`。扩展版本只改 `crx/package.json`，清单从这里读取。

## 不要提交的东西

构建产物、依赖目录和本地数据已在 `.gitignore`：`node_modules`、`dist`、`dist-electron`、`server/build`、`cli/target`、`*.db`、`*.local`、`*.local.*`。`userdata.local`、`.env.development.local`、个人脚本和测试数据都属于这一类。

## Git 提交

提交说明使用下面的格式：

```text
type(project): 说明
type(project/module): 说明
```

`project` 只能是 `cli`、`client`、`crx`、`frontend`、`server`。一次提交只包含一个子项目的代码，不能把两个子项目混在同一次提交里。跨子项目的功能拆成多次提交，说明里写同一件事。

`module` 按这次改动的功能来写，例如 `inspect`、`folder`、`import`、`find-similar`、`scripts`。改动比较杂，或者牵涉这个子项目的整体或底层时，可以不写 module：`feat(frontend): UI界面框架重新设计`。

常用 `type`：

| type | 用途 |
| --- | --- |
| `feat` | 新功能或用户可感知的能力变化 |
| `fix` | 修复不符合预期的行为 |
| `refactor` | 不改变外部行为的结构调整 |
| `optimize` | 性能或实现上的优化 |
| `style` | 样式或纯表现调整 |
| `deps` | 依赖版本调整 |
| `docs` | 文档。仓库根目录的文档也用它，此时不写 project |

说明用简体中文，写这次提交要达成的结果。可以在一条说明里用分号并列同一提交中的几件事。

提交粒度按工作单元，不按文件数：

- 一个较大模块的改动放在同一次提交。
- 几项彼此相关的小调整可以打包成一次提交。
- 不要为了让历史更碎，把同一次工作里的每个小改动单独提交。

`CHANGELOG.md` 跟这次改动相关性最大的那次提交放在一起。一次功能跨多个子项目时，更新日志只进入其中最相关的一次提交，不要为了它再拆一次提交。只有单独修改更新日志、没有对应的代码提交时，才使用 `docs:`。`README.md`、`AGENTS.md` 不属于任何一个子项目，单独修改时同样用 `docs:`。

示例：

```text
feat(frontend/inspect): 列表页新增检视模式
feat(server/folder): 目录描述字段
feat(frontend/folder): 目录描述字段
fix(client): 修复网络断开后 WebSocket 无法恢复的问题
docs: 精简未发布版本的更新日志
```

## 版本发布

决定发布时，把更新日志顶部的 `## [Unreleased]` 改成 `## [x.y.z] - YYYY-MM-DD`，并把这次有变动的子项目版本号改成同一个版本。这些修改单独一次提交，说明固定为：

```text
release version x.y.z
```

这次提交只放版本号和更新日志的版本标题、日期，不夹带功能代码。

应用本体的 `client`、`frontend`、`server` 版本保持一致，发布时一起修改。`crx`、`cli` 只有这次发布包含它们的改动时才修改；没有改动就保持原版本。扩展清单不单独写版本号。

功能开发期间不要提前改这些版本号。新的用户可见变化写进 `## [Unreleased]`，等发布提交再标上版本和日期。

## 更新日志

`CHANGELOG.md` 面向使用应用的人，记录一个版本里能感知到的产品变化。它不是开发日志，也不按提交逐条翻译。

先判断这条变化该不该出现：

1. 用户能不能感知到功能、界面或行为变了。不能感知的重构、内部整理、实现替换，不写。
2. 它是不是当前这个未发布改动内部的后续调整。开发一项较大改动时，后面往往会补交互、修缺陷、调实现。只要还在这次改动的范围内，并且还没有随版本发布，就只把它当作这次改动的一部分，去改已有条目，或什么都不写。不要为这些内部调整新增条目。
3. 缺陷是否独立于那次改动、并且用户会把它当成另一个问题。已发布版本里的缺陷，或用户能单独遇到的问题，写进 `Fixed`。

例如，在开发「检视模式」的未发布期间，为其补过渡动画、补右键菜单、修复定位，都不另开条目。用户最终看到的是「新增了检视模式」。如果发布之后又修了检视模式的一个缺陷，那才是下一次版本的 `Fixed`。

条目保持笼统。一条对应一个功能点或一类体验，不罗列文件、接口和实现步骤。同类的小调整合成一条。

每个版本只使用这些小节，没有内容的小节不写：

- `Added`：新增加的功能。
- `Changed`：已有功能在设计上的变更。
- `Removed`：移除的功能。
- `Fixed`：不符合设计的行为被修复。
- `Optimized`：没有大的设计变化、但用户能够察觉的小调整。
- `Performance`：性能变化。
- `Refactor`：用户感知不到的代码、结构或构建调整。少用；多数内部重构不需要留下记录。

应用整体的变化不加前缀。只有某一侧单独变化、应用本体无感知时，在条目开头加上前缀，例如 `**[CRX]**`、`**[CLI]**`、`**[SERVER]**`、`**[CLIENT]**`。

每条先用一个短名称点出功能，再写一句用户能看懂的变化。`Fixed` 写清原来的现象和正确行为；原因只在有助于理解时补一句。条目可以分成几行，但不要写成排查记录。文末的原有编写说明与本节一致，发生冲突时以本节为准。
