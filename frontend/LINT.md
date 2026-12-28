# LINT Document

## 文件组织规范

### src文件组织形式
```
assets/                 -- 静态资源文件

functions/              -- 主函数库
utils/                  -- 工具函数库
constants/              -- 常量定义
modules/                -- 全局服务模块
services/               -- 服务层

styles/                 -- 全局样式

components/             -- 与业务无关的轻组件
components-business/    -- 轻量业务组件
components-module/      -- 重型业务组件

views/                  -- 页面组件

routes.ts               -- 应用级路由
main.ts                 -- 主文件
App.vue                 -- 根组件
```

### 组件
以**SFC**组件为主。SFC组件使用`setup` + `typescript` + `HTML` + `sass`编写。逻辑组件或特殊组件使用**TSX**编写，且这类组件一般使用inline CSS。避免使用散落的sass文件。

组件类内容主要分为3部分。

#### views
views文件夹存放**页面组件**。页面组件由路由索引，构成App的主要现实内容。页面组件几乎不会复用，各自保持在路由或组件树上的相应位置。
```
views/
    <XXX>/          -- 一个页面组件
        <YYY>/      -- 此页面的子页面，或者较为复杂的子组件
        <XXX>.vue   -- 此页面组件的主组件
        <...>.vue   -- 其他较为简单的子组件
```
此结构可递归嵌套。

子组件通常可平铺在同级文件夹下，或者较为复杂时放入次级文件夹组装。但是，如果需要复用或者过于复杂，还是应该拆出去放在重型组件库。

页面结构中会有很多的service注入，一般来说，这些代码应该放到service层，不应该在view下直接编写了。

#### components-module
components-module文件夹存放**重型业务组件或系统功能组件**。它们通常聚焦于一套完整的业务功能，与业务耦合严重，或者存在跨页面复用。
例如，一套完整的Tag编辑器、全局对话框系统。

components-module文件夹按用途分类管理这些重型组件。组件需要被导出到上一级的分组文件夹以方便批量引用。

#### components-business
components-business文件夹存放**轻型业务组件**。它们通常实现一些轻量级、局部的业务相关组件。例如，各类表单元素编辑器和表单元素展示套件。

components-business文件夹按用途分类管理这些轻型组件。组件需要被导出到上一级的分组文件夹以方便批量引用。

#### components
components文件夹存放**轻型组件或单一功能组件**。它们一般专注于单一功能，比较轻量，或者是与业务无关的外围组件。例如，Grid视图、虚拟滚动视图、布局组件、定制表单组件。

components文件夹按用途分类管理这些轻型组件。组件需要被导出到上一级的分组文件夹以方便批量引用。

#### 功能组件组织清单
* `components`
    * `form`: 简单的表单类组件，如输入框、按钮、选择器等。
    * `universal`: 简单的显示元素组件，如进度条、星星、换行文本、标签。
    * `logical`: 逻辑型组件，只负责逻辑功能且通常没有DOM实体，如懒加载、编辑控制器等。
    * `interaction`: 有复杂交互逻辑的交互组件。
    * `data`: 有复杂交互逻辑的数据组件，如虚拟滚动视图。
    * `layout`: 布局框架，如顶栏、内容区、右侧详情面板和面板轨。
* `components-business`
    * `element`: 业务相关的封装元素，如 MetaTag 展示组件、画集卡片等。
    * `form-display`: 面向业务实体的展示组件。
    * `form-editor`: 面向业务实体的编辑组件。
    * `top-bar`: 装配到内容顶栏的功能组件。
* `components-module`
    * `data`: 某个场景下的复杂数据交互，如 ImageDataset、TagTree。
    * `common`: 多处复用、已经接好功能和 API 的区块，如详情面板、标签栏。
    * `module`: 全局安装的消息组件，如 MessageBox、Toast。
    * `dialog`: 全局对话框。
    * `callout`: 小型信息悬浮框。
    * `inspect`: 列表页内查看原图的检视模式。
    * `preview`: 独立窗口或嵌入式预览。

#### 所有组件名称用词规范
所有组件都需要遵循下面的用词规范，使名称清晰可辨。
* `TopBar`: 内容区上方的顶栏。
* `Pane`: 内容区右侧可开关的详情区域。
* `Panel`: 右侧面板轨里打开的功能面板，如导入、相似项、暂存区、后台任务。
* `Rail`: 主窗口最右侧的图标条，用来开关详情和上述面板。
* `SideBar`: 历史命名，现在指详情面板中的详情内容，不是左侧导航。新代码不要再做成左侧导航栏。
* `Dialog`: 屏幕中央弹出的、遮蔽背景的大块交互对话框。
* `CallOut`: 小型信息悬浮框。
* `Page`: 覆盖整个窗口的页面，一般只用于组件树。
* `View`: 覆盖整个窗口的视图区域，有时也指这样的视图组件。
* `Inspect`: 在当前列表页查看原图，并用侧栏网格或方向键切换。
* `Preview`: 在独立窗口中查看原图。
* `MessageBox`: 窗口正中弹出的小型通知或确认框，是 Dialog 的一种。
* `Toast`: 窗口内弹出的消息通知。
* `Notification`: 通过系统 API 弹出的消息通知。

### 代码
#### functions
存放各类功能代码。
* `http-client`: HTTP请求客户端，将server的API封装为有类型声明的可访问形式。非composition API。
* `ipc-client`: IPC请求客户端，将client的IPC封装为有类型声明的可访问形式。非composition API。
* `ws-client`: WebSocket客户端，将server的WebSocket封装为有类型声明的可访问形式。非composition API。
* `app`: 定义一套组装起来的client访问套件，提供了与程序基础运行环境相关的所有信息和操作，以及各类请求客户端的访问入口。是composition API。

#### modules
面向全局安装的、提供全局性的功能服务模块，例如keyboard全局事件服务、document全局控制服务、router全局导航服务等。

#### services
将各类功能组织起来形成服务层，直接面向 view 插入和注入。面向 view 的一般都是 service，尽量避免直接引入 functions 层。

服务层目前分为：
* `base`: 面向组件树安装的页面基础能力，如面板、选择、列表上下文。
* `common`: 在多个页面复用的业务模块。
* `main`: 各主页面的数据服务。
* `setting`: 偏好设置的数据服务。

#### constants
提供各类公共定义体系，例如惯用名称定义等。

#### utils
提供各种业务无关的工具函数库。
