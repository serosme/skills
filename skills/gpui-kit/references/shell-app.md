---
name: gpui-kit-shell-app
description: gpui-shell JavaScript 应用开发：模块、View、元素、样式、状态、异步、浮层、Dock、清单与能力、CLI（Preview）。
---

# GPUI Shell 应用开发

`gpui-shell`（Preview）让 Rust GPUI 应用可用 JavaScript 扩展：插件是主要目标，也可完全用 JavaScript 写独立应用（运行时为 QuickJS，无 WebView/DOM/HTML/CSS/Node）。脚本只描述界面，宿主渲染、布局、文本编辑、虚拟化、焦点与系统能力留在 Rust；脚本 `render` 只在失效时重建描述，不随显示帧重复执行。它不适用于需要 Web 内容、DOM 或 Node 包的场景。

## 模块与入口

| 模块 | 内容 |
| --- | --- |
| `gpui-kit`（别名 `gpui`） | GPUI 元素与 shell 桥接：`View`、`div`、`svg`、`image`、样式表、调度、`FocusHandle`、共享类型 |
| `gpui-base` | 布局辅助与无样式组件、主题：`v_flex`、`h_flex`、`Button`、`InputState`、`CalendarState` 等 |
| `gpui-component` | 预构建在 `gpui-shell` 发布二进制中的主题化组件目录 |
| `gpui-fps` | `fps_monitor()` 性能 HUD |
| `gpui-shell` | 仅类型概念，无运行时导出 |
| 标准层 | `buffer`、`path`、`url`、`crypto`、`zlib`、`console`、`process`、`os`、`fs/promises`、`net`、`websocket`、`fetch`、`TextEncoder`/`TextDecoder`；无 `node:` 别名、无包名解析、无 CommonJS `require` |

- 入口 `main.js` 必须 `export default` 一个继承 `View` 的类；非类默认导出会被拒绝。`init(?: props, cx)` 在实例创建时运行一次；`render(cx)` 返回一个元素、`Entity` 或字符串，只在失效时运行；嵌套 View 可定义 `update(props)`。模块顶层和 `constructor` 没有 `cx`，不能在顶层启动工作。
- 元素构造器：`div()` 无布局元素；字符串本身就是元素（直接 `.child("text")`，没有 `text()`）；`svg(path)` 从应用根读取单色图标并随文本颜色；`image(path)` 从应用根读取全彩图片；`h_flex()`/`v_flex()`/`Button.new(id)`/`Link.new(id)`/`Checkbox.new(id)`/`Switch.new(id)`/`Input.new(state)` 来自 `gpui-base`；`fps_monitor()` 来自 `gpui-fps`。
- 元素用 `.new(id)`（如 `Button.new("save")`），不用 `new Button(id)`；类只用于 `View`（`class Counter extends View`）。`gpui-component` 同时接受旧式 `new Button(...)`，新代码统一 `.new`。
- 元素是**一次性描述**：`.child()` 消费子元素，一个描述只能用于一次挂载；存储元素或复用在下一帧会抛错。不要把它存到实例字段，也不要把同一元素挂到两处。嵌套上限 64 层；元素不能包含自身。未知方法会报错（渲染失败时用诊断代理重跑一次生成可读错误）。
- 标识：`Button`、`Link`、`Checkbox`、`Switch` 的构造 ID 跨帧保留焦点与元素状态；其余 `div`/`h_flex`/`v_flex` 默认以树中位置为身份，条件分支会移位状态，需用 `.id("toolbar")` 给稳定名称。忽略元素已有 ID 会警告。周期列表用 `` `item-${item.id}` ``，不要用会随过滤变化的下标。
- 事件：`Button.on_click(handler)` 在点击与键盘激活时调用 `handler(event, cx)`；`Checkbox`/`Switch` 用 `.on_change(handler)` 收到 `handler(checked, cx)`；受控状态由脚本保存并在下一次 render 传回。行为方法包括 `.disabled(value)`、`.selected(value)`、`.checked(value)`、`.accessibility_label(text)`、`.tooltip(text)`、`.on_key_down/up`、`.on_mouse_down/up(button, handler)`、`.on_mouse_down_out`、`.on_window_mouse_move/up`、`.on_scroll_wheel`、`.on_pinch`、`.on_action(action, handler)`、`.key_context(name)`、`.track_focus(handle)`、`.tab_index(n)`、`.tab_stop(value)`、`.role(name)`、`.aria_selected`、`.aria_active_descendant`、`.overflow_scrollbar/overflow_x/y_scrollbar`。只有可输入元素会安装输入回调，其他组件上的处理器会被记录但不会到达 GPUI；焦点与命中路径决定可达性，例如不能接受焦点的组件收不到键盘事件。
- 回调属于生成它的那次描述，描述被事件重放时仍可调用；回调不是订阅，需要跨渲染保留必须用 `InputState.on(...)` 等保留订阅。元素描述中嵌套太深或重复挂载会立即抛错。
- 文本：`div().text_size(12).child("AAPL")`；样式来自持有文本的元素。图片路径相对应用根解析，越界被拒绝，缺失路径按路径报告一次；单资产最大 16 MiB，资源树枚举上限 10,000 项与 1 MiB 名称字节。

## 样式

`gpui-kit` 风格是链式方法：无参样式方法由 GPUI 反射表生成，保持 Rust `snake_case`（`items_center`、`text_color`、`gap_2`、`on_click`）；应用自定义变量与方法用普通 JS `camelCase`。带参样式方法手工绑定且只接受内置表。

- 长度类型：`Length` 可为数字（像素）、`"12px"`、`"1.5rem"`、`"50%"`、`"auto"`；`DefiniteLength` 不能 `"auto"`；`AbsoluteLength` 只能是像素或 rem。参数方法族：`w/h/size/min_w/min_h/min_size/max_w/max_h/max_size`、`p/px/py/pt/pb/pl/pr`、`m/mx/my/mt/mb/ml/mr`、`inset/top/bottom/left/right`、`gap/gap_x/gap_y/flex_basis`、`flex_grow/flex_shrink`、`border*`、`rounded*`、`bg/text_color/text_bg/border_color`、`text_size`、`line_height`、`font_family`、`opacity`。`line_height(1.45)` 裸数字是倍数，`"18px"` 是固定高度。
- 颜色：优先用 `cx.theme().colors.*`（`background`、`foreground`、`surface`、`surface_foreground`、`primary`、`primary_foreground`、`secondary`、`secondary_foreground`、`muted`、`muted_foreground`、`accent`、`accent_foreground`、`selection`、`destructive`、`destructive_foreground`、`border`、`input`、`ring`）；`cx.theme()` 返回当前主题的只读快照，包含 `colors`、`spacing`、`radius`、`appearance`、`is_dark`；不要写死颜色字面量，主题切换会使所有 View 失效重建。样式层只有颜色解析主题令牌；间距/圆角标尺在主题中提供但样式方法只接受长度，脚本应自定义常量标尺。`Color` 也可为 `#rgb`/`#rrggbb`/`#rrggbbaa` 字面量。
- 状态样式：`.hover(s => s.opacity(0.8))`、`.active(...)`、`.focus(...)` 在构建 Snapshot 时解析为原生样式，悬停/焦点/按下的指针移动**不会调用 JavaScript**。`active` 与 `focus` 需要稳定元素身份：普通 `div` 默认按树位置（稳定树中跨渲染有效），控件已有 ID。`Switch` 忽略状态样式（其交互元素是轨道而非根），改为样式化外层行。可用 group hover 等模板方法。不绑定语义状态样式（checked/selected/disabled），需用 `.when(condition, ...)` 表达。
- 溢出滚动：需要稳定 `.id(...)` 的 `.overflow_y_scrollbar()` 等会绘制 gpui-component 原生滚动条；不支持滚动条的任意元素可自行组合。
- 动画：原生 motion 只支持数值像素长度的目标值过渡与弹簧（以及旋转等模板）；相对值 `"50%"`、`"1rem"`、`"auto"` 被拒绝；元素需稳定 ID，否则树位置变化会改变动画身份。任意关键帧与逐帧 JS 回调、语义状态样式、间距/圆角令牌名均尚未绑定。

## 状态与 View

- `main.js` 默认导出的 View 类在 `init` 中初始化实例字段；没有 `useState` 或依赖数组。修改状态后调用 `cx.notify()`；不调用不会重绘。`render` 只在以下情况重建 Snapshot：事件/任务中的 `cx.notify()`、脚本热重载替换、主题变化（`cx.theme().colors.*` 在 render 时固化进 Snapshot）、宿主调用 `ScriptView::refresh`（普通宿主 `cx.notify()` 只是重绘，不运行脚本）。同一帧前多次 notify 可合并；`render` 成本由失效频率决定，不随显示刷新率线性增长。
- 作用域阶段（`ScopePhase`）：`render` 可读状态、构建元素、注册回调；不可 `notify`、打开浮层、创建保留状态。`event` 与 `task` 全部可做。`layout`（虚拟列表项渲染器的布局期）只可读状态与构建元素，不可 `notify`、开浮层、创建保留状态。宿主调用越界会得到带阶段名的拒绝错误。
- `cx` 由调用作用域生成，带代数校验；事件处理器、`init`、`render`、`cx.spawn` body 收到它；不能跨调用保存（例如抓住旧 `cx` 在对话框按钮里使用会报 stale-context）。
- 保留状态只在 `init` 或事件/任务中创建，不能在 `render` 创建。`InputState.new({ placeholder, value })`（两选项可选）：`value()`、`set_value(text)`、`focus()`、`on(event, handler)`、`release()`；`Input.new(state)` 渲染；`InputState`/`TextareaState` 事件：`change`（文本改变）、`submit`（Enter，`event.secondary`/`event.shift`）、`focus`、`blur`；`gpui-base` 与 `gpui-component` 的 `InputState` 事件一致，但各模块 `Input` 只接受自己的状态。`Input` 默认居中行、全宽、点击框内任意处聚焦，可样式覆盖。
- `CalendarState.new()` 创建；`month_days()`（月→周→天，每周 7 天）、`year()`、`month()`、`today()`（创建时读取）、`value()`/`set_value(next)`、`next_month()`/`prev_month()`（不能在 `render` 调用）、`on("change", handler)`、`release()`。
- 异步：`cx.sleep(ms)` 返回前景计时 Promise；`cx.spawn(body, opts?)` 调用 `body(cx)` 并接管返回的 Promise，未处理拒绝会带脚本栈写入 `tracing::error!`；`cx.timer.after(ms, handler, opts?)` 与 `.every(ms, ...)`；均在主线程运行，没有 Worker；取消的 `cx.sleep` 永远 pending（续体不运行，也不伪造错误）。默认任务归当前 View，View 销毁取消；`{ owner: null }` 使其在 View 外存活。`init` 之外没有模块顶层上下文；没有全局 store（只有持久化存储与模块作用域）、未绑定 `gpui.action`/`gpui.keymap`（仅 ShellRoot 自有 Tab/Shift-Tab/Escape）、无多窗口 API、无 `gpui.gc_stats()`。

## 浮层

浮层只能从事件处理器或任务中打开/关闭；在 `render`/`layout` 中会按阶段名拒绝。浮层依赖 `ShellRoot`（宿主窗口已提供）。Windows 全局对象除浮层外还提供 `rem_size()`/`line_height()`/`viewport_size()`/`bounds()`/`mouse_position()`/`appearance()`（`"light"`/`"dark"`）/`is_window_active()`/`is_fullscreen()`/`is_maximized()`，以及 `set_rem_size(size)`、`refresh()`、`focus_next()`/`focus_prev()`、`dispatch_action(action)`、`activate_window()`/`minimize_window()`/`zoom_window()`/`toggle_fullscreen()`。

- Dialog：`window.open_dialog` 打开；根提供背景、定位、层叠、焦点陷阱与表面，宽度、内边距、边框、字号与按钮由脚本决定。选项默认 `escape_dismissable: true`、`backdrop_dismissable: true`。不要写 Rust 风格 `|event, window, cx|` 处理器；不要把打开时的 `cx` 带入对话框，闭包数据并从对话框回调参数取 `cx`。`open_dialog` 返回深度而非关闭 Promise；需要结果用回调写回状态。没有定位选项（对话框居中）；没有专用 tooltip/context-menu API（可用 Popover 与 HoverCard 作为锚定表面）。
- Sheet：同时最多一个；`window.open_sheet` 默认右侧，`window.open_sheet_at` 接受 `"left"`/`"right"`/`"top"`/`"bottom"`；没有选项，Escape 或背景关闭（仅当其上没有对话框时）。`close_all_dialogs` 清空对话框栈但不关 Sheet。
- Toast：字段 `title`（必填）、`description`、`level`（默认 `info`，可 `success`/`warning`/`error`）、`timeout`（毫秒，默认 5 秒；`null` 常驻，省略保持默认）、`id`（用于替换与关闭）。重复失败用固定 `id` 合并为一条，成功后 `remove_toast`。
- 层叠顺序：内容 → Sheet → 对话框栈（旧在下）→ Toasts（最上，永远不被遮挡）。只有最顶层对话框绘制背景；Escape 只关最顶层对话框；下层对话框禁用键盘；`escape_dismissable: false` 只撤销 Escape 绑定，内部关闭控件仍可用；Enter 在浮层宿主不自动确认；背景点击只在最顶且允许时关闭。
- 浮层打开/关闭 API 的精确名称以生成类型 `gpui-kit.d.ts` 与 `api.md` 为准；没有结果 Promise、没有 tooltip/context-menu 专用绑定。

## Dock 与面板

脚本 `DockArea.new` 需要宿主调用，必须在 `init` 或事件处理器中创建；所有修改布局的方法也不能在 `render` 中调用。布局编辑在调用返回时生效。面板 `name` 必填，命名空间为 `shell:<application>/<name>`，保存与 `register_panel` 都靠它找回；`serialize()` 保存时不进行宿主调用，只返回普通数据且不触碰 Entity/`cx`；`deserialize(data)` 在 View 重建后调用，可访问实体。卸载后应用的面板位置与状态仍保留。

- Chrome 处理器：`tab_bar(group => ...)`、`empty_group(group => ...)`、`drop_indicator(drop => ...)`、`dock(dock => ...)`；在 GPUI 布局阶段以解析后的状态调用，描述按处理器与解析状态缓存，不变帧用 Rust 重放。处理器内不能注册脚本回调（会破坏事件生命周期），改用原生命令：`select_tab(group, index)`、`close_panel(group, panel_id)`、`toggle_zoom(group)`、`drag_tab(group, index)`、`drop_tab(group, index?)`、`toggle_dock(dock)`、`resize_dock(dock)`。
- `dock` 处理器拿到一个元素与状态，其返回值替换 dock 内容，必须在其中放置 `dock_content()`；忘记时仍会在其后绘制面板并给出警告。锁定布局只禁止重排/放置，仍可调整大小。从 Rust 使用 `DockArea`、`dock_area(...)`、`DockArea.register_panel` 等公开接口。

## 清单与能力

- 清单 `gpui-shell.json` 是惰性数据；识别 `id`、`name`、`version`、`shell-version`、`entry`、`dependencies`、`capabilities`，仅 `id`、`name`、`entry` 必填；未知字段、非法反向域名 ID、非法显式 SemVer、不兼容 `shell-version`、越界 entry、未知 `${...}` 占位符都会在运行前使清单无效。`version` 缺省报告 `unknown`；`shell-version` 指最低兼容 gpui-shell 版本，省略接受当前运行时。`id` 允许 `a-z`、`0-9`、`.`、`-`、`_`，禁止 `..`；它决定数据目录。
- 能力默认全部拒绝（Rust `Capabilities::default()` 为空集）；唯一清单层约定是未提及 `storage` 时默认授予该应用自己的 `localStorage`（可 `"storage": false` 拒绝）。本地运行目录 `gpui-shell <dir>` 额外授予：读应用目录与其存储目录、写存储目录、storage、exit 请求；**不授予**剪贴板、进程执行与网络；有清单时清单授予额外叠加（不替换这两个目录）。插件/正式运行只按清单与宿主策略。
- 清单示例字段：`capabilities.fs.read`/`fs.write` 根路径；`network.hosts` 与 `network.http`（规则含 `scheme` 默认 `https`、`host`、`port` 默认该 scheme 标准端口、`methods`、`path_prefixes`，绑定 scheme+有效端口+host+method+path）；`fs.execute`（命令白名单数组或 `"*"`，其他字符串如 `"git"` 会被清单拒绝）、`process.exit`、`process.env`、`clipboard.read/write`、`storage`。拒绝信息会说明需要声明什么（如 `filesystem read is not granted; declare capabilities.fs.read in the manifest`）。
- `fs` 路径根：`${pluginDir}`（应用目录）、`${dataDir}`（存储目录）、`${homeDir}`（HOME/USERPROFILE）；相对路径相对应用目录；不展开环境变量、`~`、`$HOME`、`${HOME}`，这些会被清单拒绝并提示用 `${homeDir}`；home 未知时移除该根；`os.homedir()` 无需授权。应用目录内根路径跟随软链后必须仍在目录内，越界调用抛错；外部目录请写明确绝对路径或 `${homeDir}` 相对路径。`fs/promises` 全部 Promise：`readFile(path)`→`Uint8Array`，`readFile(path, "utf8")`→文本，`writeFile`、`readdir`（按名排序；`{withFileTypes: true}` 给 `Dirent`）、`exists`、`unlink`、`rmdir`、`mkdir`、`stat`（跟随软链）等；`readFile` 单文件上限 64 MiB，`writeFile` 单次 8 MiB，`readdir` 最多 10,000 项或 1 MiB 名称字节。`render` 不能 await，读取放在 `init`/事件并保存结果。
- `localStorage` 持久化（按 `id`）与 `sessionStorage` 进程内存；成员 `length`、`key(index)`、`getItem`、`setItem`、`removeItem`、`clear`、`flush()`（写入磁盘后 resolve）。存储上限：单文件序列化 ≤8 MiB、≤4096 键、单值 ≤1 MiB、并发 flush barrier ≤1024。存储位置：Linux `$XDG_DATA_HOME/gpui-shell/apps/<id>/store.json`（默认 `~/.local/share`），macOS `~/Library/Application Support/gpui-shell/apps/<id>/store.json`，Windows `%APPDATA%\gpui-shell\apps\<id>\store.json`。未授予storage时 `localStorage` 抛错，应降级告知用户。
- 剪贴板需要宿主调用；无 `cx` 时报告错误。`console` 是全局 `debug/log/info/warn/error`。`process.run(command, args, { cwd, timeoutMs })` 返回 Promise，捕获而非继承输出，子进程使用清空的环境（不继承宿主密钥，也不能添加环境变量），`code` 成功为 0、被信号杀死为 -1；执行受 30 秒、stdout 8 MiB、stderr 8 MiB 上限约束，越界会杀死并回收子进程，默认超时 30 秒，`cwd` 必须在已授予读根内。`process.spawn` 流式：`on("stdout"|"stderr", (text, cx) => ...)`（`lines: true` 按行、跨读取拼接、最后一行即使无换行也交付、UTF-8 跨读取解码；单行超 8 MiB 会终止进程）、`on("exit", ({code, signal, error}, cx) => ...)` 在最后输出后触发一次（`error` 表示运行时因超时/行过长终止）、`stdin: "pipe"` 时可 `write(text)`/`end()`、`kill()` 杀整个进程组（Windows 为 Job Object）；`process.exit` 只是请求，需要 `capabilities.process.exit` 且宿主安装 `on_exit_request`，否则调用抛错；`process.env` 始终是对象，无授权也可 `?? fallback`。
- 沙箱硬限制：JS 堆默认无限（宿主可设 `set_heap_limit`）；解释器栈 1 MiB；元素嵌套 64 层；View 嵌套 65 层；单 JS 模块源文件 8 MiB；每运行时未完成宿主任务 1,024；单次调用时限：render 与 layout 2 秒、event 与 task 5 秒、调用外（如模块求值）10 秒。开发模式 `--dev` 不放松能力门槛，只恢复动态代码构造与可写内置原型。

## CLI

```text
gpui-shell run [<name> | -d <directory>] [--watch] [--dev] [--packaged]
gpui-shell dev [<name> | -d <directory>] [--dev]
gpui-shell new <directory>
gpui-shell check <name> | -d <directory> [--print-spec]
gpui-shell types <name> | -d <directory>
gpui-shell agents [<name> | -d <directory>]
gpui-shell bundle [<name> | -d <directory>] [--platform <platform>] [--icon <png>] [--out <dir>] [--download-url <url>]
gpui-shell list
```

- 参数规则：含路径分隔符的是目录；裸名字是 `~/.gpui-shell/apps/<name>` 的已安装应用；`-d`/`--dir` 总是目录；无参数运行可执行文件旁的 `app`/`Contents/Resources/app`，找不到打印帮助。安装应用就是复制/链接目录到 `~/.gpui-shell/apps/`；`list` 打印已安装应用及其清单请求的能力而不执行。
- `new` 仿 `cargo new` 在当前目录创建 `<directory>`（拒绝已有文件的目录），写出 `gpui-shell.json`（id 由目录名派生）、带标题栏与按钮的 `main.js`、`.gitignore`（含 `dist/`）、`jsconfig.json`、`gpui-kit.d.ts`、`AGENTS.md`。
- `dev` 是开发方式：监听目录（轮询 4 次/秒、写入去抖 200 ms），重载时重新读取**所有**模块（包括入口），日志 DEBUG；`run --watch` 同样重载。加载失败显示可选错误面，不让宿主崩溃。
- `check` 加载应用并在不显示的窗口中渲染一帧，退出码 0 成功 / 1 失败；能捕获未知样式方法、参数类型错误、元素复用、阶段违规等动态错误；`--print-spec` 额外打印构建的元素描述。`types` 写出 `gpui-kit.d.ts`、拉取并链接清单的 Git 依赖到 `node_modules` 并在缺少 tsconfig/jsconfig 时生成 `jsconfig.json`。类型声明不表达能力是否授予、元素/`cx` 生命周期限制、方法适用于哪个组件（所有元素共享一个原型，`.checked(true)` 在 `div` 上合法但无效）。脚本建议用 `// @ts-check`。
- `agents` 打印或写入 `AGENTS.md`（仅当文件由它生成、首行标记匹配时替换）；内容包含无 DOM、状态在 init、改后 `cx.notify()`、元素一次性、能力默认拒绝等规则，以及当前二进制的模块与组件目录。
- CLI 选项：`--packaged` 供 bundle 启动器使用（要求清单、按 id 存数据、不写编辑器文件）；`--dev` 仅 `run`/`dev`；`--print-spec` 仅 `check`。
