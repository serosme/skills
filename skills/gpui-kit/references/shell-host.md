---
name: gpui-kit-shell-host
description: gpui-shell 宿主与运行时：依赖包、HostModule、Rust 托管、性能计数器、引擎边界与脚本应用打包（Preview）。
---

# GPUI Shell 宿主与运行时

## 依赖包（Shell Package）

- 包是 Git 仓库：ES 模块、无需构建；根 `package.json` 含 `"type": "module"` 与 `main`；只导入内置模块与自身文件（`require` 不存在）；把 `gpui-kit`、`gpui-base` 当作运行时提供的模块，不列为依赖；不自行声明能力，其 `fs`/`fetch` 调用使用消费它的应用的授权。
- 清单 `dependencies` 把裸模块名映射到 Git 包：字符串形式 `owner/repository[#ref]`（严格 `owner/repo` 字符与单个 `#`、合法 Git ref 名）或完整 Git URL（含 `ssh://`、`git@host:owner/repo`）可带 `#ref`；旧的对象形式（显式 `branch`/`tag`/`entry`）继续支持。无 `#` 默认 `main`；分支/标签/远端 `HEAD` 每次加载都重新解析拉取；提交 ID 固定不变，发布应用应固定标签或提交。
- 解析规则：`"pkg"` → 入口；`"pkg/src/style"` → 包内文件（可省 `.js`）；包内 `"./theme.js"` → 包自身文件；包内 `"gpui-kit"` 等 → 内置模块；另一个已声明依赖名 → 其入口；包通过裸名访问应用文件被拒绝。解析越过所在 checkout 的说明符在加载前拒绝（`../` 不能走出包；应用目录同理）。
- 入口：`package.json` 的 `main`（或对象形式 `entry`）必须是 checkout 内的文件；畸形 JSON、非字符串 `main`、入口缺失/非文件/越界都会在应用 JS 运行前使加载失败。缓存位于 `~/.gpui-shell/cache`（`GPUI_SHELL_HOME` 可改根；`<remote>` 为去 fragment URL 的 SHA-256；按远端加锁；checkout 按 commit 寻址且不重写，并发启动与旧热重载代各自读自己的树）。`gpui-shell <dir>`、`check`、`types`、`gpui-shell-types`、内嵌宿主 `ShellRuntime::load`、`gpui_kit::shell::write_dependency_links(root)` 会拉取并链接到 `node_modules` 供编辑器解析；拉取是加载必需，写编辑器链接失败只是降级（`types` 会报告失败）。
- 常见错误：非法简写/尾随 `#`；`could not clone Git dependency`（无远端/凭据/网络）；`git timed out after 30 seconds`（挂起交互凭据）；缓存 origin 不一致（删缓存重试）；`package.json main must be a string`；`has no entry`；`cannot resolve module`（子路径缺失或越界）。
- 发布建议：根 `package.json` 带 `main` 与 `"type": "module"`；单一入口 `src/index.js` 只导出公共面（其余靠子路径作逃生口）；源码旁提供生成 `.d.ts` 或 JSDoc（通过 `types` 字段）；用标签发布；仓库加 `gpui-shell` topic。

## HostModule

脚本不能加载原生扩展；方向相反：宿主在编译期注册愿意暴露的 Rust，脚本按模块导入。

```rust
use gpui_shell::{HostModule, HostValue, host::HostBrand};

gpui_shell::export_module(
    HostModule::new("native")
        .declarations("export function greet(name: string): string;")
        .function("greet", |arguments| {
            let name = arguments.string(0)?;
            Ok(HostValue::from(format!("Hello, {name}")))
        }),
)
.expect("register the native module");
```

- 为什么用 import 而非查找：拼错导出在模块图链接时失败并指明模块与导出，而不是等到某帧运行；类型声明可从注册表生成，编辑器可检查。默认注册表为空（与 `Capabilities::default()` 一样）；未注册模块的导入按名报错。`export_module` 拒绝运行时保留名（完整列表 `gpui_kit::shell::RESERVED_SPECIFIERS`），HostModule 注册优先于应用目录同名文件解析。每个模块的导出名两侧必须一致；注册表只检查名字，不读类型签名。
- 边界是普通数据：函数接收 `HostArguments`（`arguments.string(0)`→`&str` 或错误；`.number(0)`→`f64`；`.integer(0)`→`i64` 拒绝小数；`.boolean(0)`→`bool`；`.value(0)`→原始 `HostValue`；`.get(0)`→`Option<&HostValue>`）并返回 `HostValue`（null/bool/number/string/array/object 六种）。不接收脚本句柄；记录用 `HostObject::new().field("symbol", "AAPL.US").field("last", 224.22)` 构建（顺序由宿主定）；错误 `HostError::new("no such symbol")` 在脚本中作为可 `catch` 的 `Error` 抛出。类型声明只声明导出，不声明异步返回时必须写 `Promise<...>`（注册表不检查签名）。不支持类与对象标识（用工厂函数返回记录替代）、单注册表内按函数授权、从脚本传回调给宿主或流式回调。
- 三条运行规则：**不得回调脚本引擎**（调度器直接拒绝嵌套调用，返回可诊断错误）；**读写宿主状态是目的**（通过 `gpui_kit::shell::with_current_app` 访问 `App`，在实时调用外返回 `None`）；**其中的 `cx.notify()` 在调用退栈后送达**（不会在调用它的脚本底下立即重渲染）。
- 阻塞工作用 `async_function`：同步半段在主线程调用，校验参数、用 `with_current_app` 读 `App` 并复制出拥有所有权的数据，返回 `Send + 'static` future；异步半段在 GPUI 后台执行器运行，脚本得到 Promise。脚本侧：同步半段被拒在调用点抛 `TypeError`；future 失败以带 `module.function` 的 Promise 拒绝；View 销毁或应用重载使调用取消时 Promise 永远 pending（不伪造错误）。`HostModule` 不支持导出类、对象身份、流式/回调；一个策略授予整个注册表，没有按函数权限开关。

## 宿主接入

- `ShellRuntime` 拥有一个 VM；它是内部可变 `Rc`（非 `Send`/`Sync`），必须留在拥有 `App` 的线程。`gpui_kit::shell::init(cx)` 初始化 gpui-base、令牌色板与样式表；`ShellRuntime::new(cx)?` 创建并安装为当前 `App` 默认运行时；需要多个 VM 的宿主用 `new_isolated()` 并自己保留句柄。JS 堆默认无限；对不受信代码用 `runtime.set_heap_limit(NonZeroUsize::new(256 * 1024 * 1024))` 或 `None`；限制涵盖此前加载模块（热重载会累积），不涵盖 Rust 分配的文件/响应字节；超限返回内存错误且运行时仍可用。Shell 使用 GPUI inspector 反射表暴露流式样式，会为统一依赖图启用 `gpui-base/inspector`（发布构建也有额外仪表与依赖）。
- 加载：`let root = runtime.load(&app_root, window, cx);` 返回 `ShellRoot`，可直接作为窗口根：`cx.open_window(options, move |window, cx| { let root = runtime.load(&app_root, window, cx); ... root })`；开发中 `runtime.watch(&root, window, cx)`（失败根不能 watch）。有 `gpui-shell.json` 时 `load` 校验身份元数据并采用其 `entry`，能力只作为请求，仍受宿主当前默认策略控制；无清单时入口为 `main.js`。加载会刷新 `gpui-kit.d.ts`；失败渲染可选择复制的错误面而不让宿主 panic；需要结构化错误用 `try_load`。
- 低层装配：`runtime.load_app(&root, "main.js")?` 返回 View 类型；`runtime.load_source("inline", source)?` 用于测试；`runtime.instantiate(&view_type, window, cx)?` 运行 `init` 并返回 View 对象（需要活跃窗口，因为可创建保留状态）。加载/实例化失败都是携带脚本栈的 `ShellError`。已有 Rust 组合中把脚本 View 放在 `ShellRoot` 下：`cx.new(|cx| ShellRoot::new(content.into(), window, cx))`；`ShellRoot` 拥有对话框栈、Sheet、Toast 栈、焦点恢复与 Tab 导航，等同于 `Root` 的职责；没有 `ShellRoot` 时 `window.open_dialog` 等会以明确原因拒绝。
- 刷新宿主状态：普通 `cx.notify()` 只重绘已有 Snapshot；若 Rust 改了脚本通过 HostModule 读取的状态（实体、设置、文档），必须让描述失效：`runtime.refresh(&root, cx)?`（校验 root 包含该运行时应用，然后失效脚本 View 并安排重绘，保留 `ScriptView` 私有避免跨运行时误刷）；或在脚本自身更新/宿主触发调用 `ScriptView::refresh`。运行时可能在加载时检查默认策略与清单；嵌入方可直接构造 `Policy` 给每个应用不同授权与模块注册表。
- 成本计数器（阅读方式见性能文档）：`script_renders()`、`materializations()`、`mean_script_render()`、`mean_native()`、`slowest_script_render()`、`frame_script_calls()`、`structure_repeat_rate()`、`structure_repeats()`、`structure_changes()`；帧率与失效/描述成本要分开诊断。
- 开发构建性能：仅在**构建二进制的 workspace 根**配置 `[profile.dev.package.quickjs-jit-sys]`/`quickjs-jit-core` 等才生效（库无法给依赖方设 profile）；实测把脚本 render 从 31.5ms 降到 11.3ms、物化 3.9→1.2ms（release 约 11.0/1.2ms）。依赖库无法强加给应用。
- 退出：`process.exit(code)` 是请求，不是 `exit(2)`；运行时交给宿主安装的 `on_exit_request` 决定（关闭插件面板、窗口或结束进程）；授予 `process.exit` 却未装处理器时调用直接抛错并点名 `on_exit_request`。`gpui-shell` 二进制自己安装结束进程策略并返回脚本请求码。
- 热重载：重新读取所有模块（含入口），旧模块留在堆里计入 set_heap_limit；加载失败呈现错误面；每次加载重新初始化脚本层。脚本出错是可恢复异常，宿主进程继续存活；未处理 Promise 拒绝写错误日志。
- 引擎边界：引擎通过内部接口封装，QuickJS（`rquickjs` vendored `quickjs-ng`）是唯一实现，`quickjs` 特性为默认且无引擎构建是 `compile_error!`；上方（描述 arena、物化、调用作用域、样式表、主题、能力模型、浮层宿主、热重载）引擎无关，下方仅引擎实现值转换、模块解析、方法分发、回调句柄、错误转换与语言沙箱。快照机制保证 `build_snapshot` 是进入脚本 `render` 的唯一入口，帧路径不因重绘进入 JS（虚拟列表项与 dock chrome 回调例外）；QuickJS 的 Promise job 在宿主调用边界排空，render 只注意到待处理 job 时排队前台排空。测量：443 节点脚本→Snapshot 1.4ms、Snapshot→GPUI 0.7ms、完整缓存重绘 1.8ms 且不跑脚本；节点增至 8,403 时描述约 20.5ms、缓存重绘约 27ms（含 GPUI 布局绘制）。链接 QuickJS 的代价约为剥离后二进制 +13.5 MiB（12.6→26.1 MiB）、最低程序常驻 +14 MiB（67→81 MiB）；QuickJS 与 Standard Runtime 包含在同一 `quickjs` 特性中，不能只取元素面。引擎线程：后台不触碰 VM，计时器与 fs/process/fetch/TCP/WebSocket 在后台等待后回前台执行 JS 续体；JS 计算与 HostModule 调用仍占 UI 线程， runaway 脚本由解释器中断切断（render 2s、事件 5s），`catch` 无法吞掉。

## 脚本应用打包

- 打包前必须准备稳定 `id` 的 `gpui-shell.json`（打包应用按 id 而非路径存数据；移动 `.app` 或更新不丢数据）；能力按实际需要最小声明；先 `gpui-shell check -d <app>`。
- `gpui-shell bundle -d clock`（或名字）输出到 `dist/`（可用 `--out`）：macOS `Clock.app`（`Info.plist`、`Contents/MacOS/Clock` 启动器、`Resources/app` 应用）；Linux `clock-1.0.0-linux.tar.gz` + 同目录 `install.sh`；Windows `clock-1.0.0-windows-x86_64.zip`（`Clock.exe` 即 `gpui-shell.exe`，加 `app\`）。`--platform macos|linux|windows` 默认当前平台；`--icon <png>`（正方形，理想 1024×1024）；`--download-url` 仅 Linux。`name` 决定 `.app`/Windows exe/窗口标题，其小写决定命令与归档名，`version` 进归档名与 `Info.plist`，`id` 作 bundle id、Linux 安装目录与 desktop entry、窗口应用 id；macOS/Linux 拒绝名称或下载 URL 含换行/控制字符。
- 打包会复制应用目录，但排除开发所需：隐藏文件/目录、`node_modules/`、所有 `gpui-kit.d.ts`、根 `jsconfig.json` 与 `AGENTS.md`，以及输出目录本身（`dist/` 可在应用内）。应用内软链会被跟随并以其名复制；指向目录外的软链会中止打包。其他文件都会带入，不要遗留运行不需要的测试/脚本。
- macOS/Linux bundle **不含** `gpui-shell` 二进制，可在任意平台制作且不依赖 CPU 架构；启动时按 `~/.local/bin/gpui-shell`、`PATH`、`/opt/homebrew/bin`、`/usr/local/bin`、`~/.cargo/bin` 顺序查找不低于打包版本的运行时，否则从 GitHub 下载对应 release 并校验 `.sha256`，安装到 `~/.local/bin/gpui-shell`（无需 sudo）；不会降级更新版本。无网络机器需先装足够新的 gpui-shell。启动器以 `gpui-shell run --dir <app> --packaged` 运行，按清单 id 存数据、用清单 name 作标题、不向应用目录写编辑器文件（保持已签名 bundle 密封、支持只读安装位置）。Windows bundle 是便携目录，携带 x86-64 `gpui-shell.exe`，zip 约 20MB；可从 `bundle` 获取（具体来源以文档为准）。
- macOS `.app` 未签名，需要发布时自行 Developer ID 签名与公证（见桌面打包/签名流程）；`--icon` 生成各标准尺寸的 `.icns`。Linux `install.sh` 内嵌归档 SHA-256，只安装匹配的归档，归档来源优先命令行参数、同目录归档、或 `--download-url`，安装到 `~/.local/share/gpui-shell/bundles/<id>/`（1.2.0 及以前在 `~/.local/share/<id>/`，旧安装脚本不识别新位置，降级前先卸载），链接 `~/.local/bin/<name>` 与 `~/.local/share/applications/<id>.desktop`，无需 sudo；全程仅写 `~/.local`。更新/卸载用新 `install.sh` 只移除启动器与 `app/`，保留目录中其他文件。
- 独立打包：手动把可执行文件与应用目录放一起，布局：macOS `Clock.app/Contents/MacOS/` 可执行文件 + `Contents/Resources/app/` 应用；Linux 包目录可执行文件 + 旁侧 `app/`；Windows 包目录 exe + 旁侧 `app\`。可执行文件可改名，应用按位置查找而非名字。发布二进制资产名：macOS `gpui-shell-aarch64-apple-darwin.tar.gz`、`gpui-shell-x86_64-apple-darwin.tar.gz`；Linux `gpui-shell-x86_64-unknown-linux-gnu.tar.gz`；Windows `gpui-shell-x86_64-pc-windows-msvc.zip`（每个带 `.sha256`）；固定版本把 URL 中 `latest/download` 换成 `download/v<version>`，或仓库内 `cargo build -p gpui-shell --release`。macOS 通用二进制可将两架构可执行文件合并；`iconutil -c icns Clock.iconset` 生成图标。

## API 范围速查

- 四个内置模块：`gpui-kit`（GPUI 元素 + shell 桥接：`View`、`Element`、`div`、`svg`、`image`、`list`、`uniform_list`、`PathBuilder`、`Background`、`Entity`、`Task`、`Timer`、`FocusHandle`、`Length`/`Color`/`Role`/`Anchor`/`MouseButton`/事件对象/`Size`/`Modifiers`/`Point`/`Path` 等）；`gpui` 兼容别名；`gpui-base`（布局辅助、控件、文本编辑、容器与浮层、表格列表、Dock、保留句柄、Calendar、主题）；`gpui-shell`（仅类型）；`gpui-fps`。
- `gpui-kit` 元素还包括 `list(id, item_count, get_key, render)`（逐项自测高、保持顶部项、`with_follow_mode("tail")`、`on_visible_range_change`）与 `uniform_list`；两者的 `render` 形状与虚拟列表不同（`list` 按单索引，`uniform_list` 按范围），都不取 `VirtualListScrollHandle`。
- `window` 与 `cx` 永不需要导入：`window` 是全局，`cx` 只作为参数到达。`cx` 拥有 GPUI `App` 方法（全局、主题、刷新、打开/关闭浮层、调度），事件处理器拿 `(event, cx)`。精确成员以运行时生成的 `gpui-kit.d.ts` 为准；`gpui-shell types` 可强制刷新并报告失败，清单 Git 依赖的类型随链接进入 `node_modules`。
