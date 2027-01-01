---
name: gpui-kit-features-window-platform
description: GPUI Kit 窗口与平台能力：窗口 API、多窗口、原生扩展、WebView、系统通知、移动端、自动更新与桌面打包。
---

# 窗口与平台能力

## Window

`Window` 只属于一个窗口，连接元素树与平台输入、焦点、Action 分发、绘制和窗口控制；只在 GPUI 更新或渲染该窗口时可用。`Window` 上常用能力：

| 需求 | API |
| --- | --- |
| 几何与状态 | `bounds`、`viewport_size`、`scale_factor`、`is_window_active`、`window_bounds`、`inner_window_bounds`、`fully_visible_bounds`、`visual_viewport_bounds` |
| 焦点 | `focused(cx)`、`focus(&handle, cx)`、`blur`、`focus_next`、`focus_prev` |
| 命令 | `dispatch_action(action.boxed_clone(), cx)` |
| 重绘与帧 | `refresh`、`request_animation_frame`、`on_next_frame` |
| 原生窗口 | `set_window_title`、`activate_window`、`remove_window`、`window_handle` |
| 延迟与异步 | `defer`、`spawn`、`spawn_in(window, ...)` |
| 关闭保护 | `on_window_should_close(cx, callback)`、`cx.on_window_closed(callback)` |

- `bounds()` 是全局坐标下的原生窗口矩形；`viewport_size()` 是窗口局部逻辑像素的内容区；保存位置/恢复用 `window.window_bounds()`（含可恢复状态），局部浮层用 `viewport_size()`。
- Linux 客户端装饰把阴影（20px）与边框（1px）算进 `bounds()` 与 `viewport_size()`：800×600 窗口给视图约 758×558；最大化/贴边时对应边无边框。精确内容尺寸的不可调整窗口可把初始尺寸每边放大该边框，并在 `on_prepaint` 根据根视图实际尺寸校正；服务端装饰或需把贴边窗口保留在 tile 内时不要加偏移。
- `scale_factor()` 只在设备像素边界换算；不要拿它缩放布局。`visual_viewport_bounds()` 会随移动端软键盘变化，而 `viewport_size()` 仍是布局区。指针事件与 `visual_viewport_bounds()` 使用窗口局部逻辑坐标，不能与全局 `bounds().origin` 直接比较。
- `window.focus(&handle, cx)` 前必须确保元素渲染时调用了 `.track_focus(&handle)`，否则句柄没有分发节点。焦点句柄默认不进 Tab 顺序，需 `.tab_stop(true)`。
- `window.refresh()` 标脏整个窗口，适用于没有 Entity 通知的平台/浮层变化；Entity 状态变化用该 Entity 的 `cx.notify()`。`on_next_frame` 只创建帧需求，不标脏窗口；`request_animation_frame` 只在有当前 View 的渲染路径使用。
- 关闭保护：在窗口可用时（通常在 `open_window` 构建闭包）注册 `on_window_should_close`，返回 `false` 取消平台关闭请求；`remove_window()` 是程序化显式移除。需要“最后一个窗口关闭即退出”时，用 `cx.on_window_closed` 保存订阅并在回调里检查 `cx.windows().is_empty()` 后 `cx.quit()`。关闭回调运行时 `Window` 已不可访问，需要在关闭前收集状态。
- 单窗关闭后，引用它的 `AnyWindowHandle::update` 会失败，必须处理。

## 多窗口

- `init(cx)` 仍只调用一次；每个窗口单独调用 `open_window`，每个窗口有独立 `Root`、`Context`/焦点与窗口级 `Window`。
- 共享状态使用在启动闭包中创建一次的 `Entity<T>`，把克隆句柄传给各窗口的 View；每个窗口 View 观察该 Entity 并各自 `notify`。窗口本地状态（如本窗点击计数、选中标签）保留在各窗口自己的 View Entity 中。
- `open_window` 返回 `(AnyWindowHandle, Entity<V>)`；窗口句柄选择平台窗口，Entity 选择状态。跨窗口更新前检查窗口是否还打开。
- 共享 `Global` 只用于跨窗口的统一设置/服务；每窗口的焦点、选区与文档状态留在窗口 View 或各自模型 Entity。

## 原生扩展

| 平台 | NativeMenu | 嵌入式 WebView |
| --- | --- | --- |
| macOS | AppKit `NSMenu` 挂到 `NSView` | Wry 子视图；示例可用 |
| Windows | Win32 `TrackPopupMenuEx` + `HWND` | Wry 子视图；示例需其渲染设置 |
| Linux | GPUI 绘制的 `PopupMenu` 回退，裁剪在窗口内 | GTK 宿主路径未完成，无支持路径 |

- 区分 GPUI 的 `Window::window_handle(window)`（`AnyWindowHandle`，用于后续 GPUI 更新）与 `raw-window-handle` 的原始系统句柄（用于 OS API）。
- 嵌入式子视图由 Entity 拥有：控制显示/隐藏、焦点、bounds 与销毁，必须在父窗口关闭前释放。在 `prepaint` 把 GPUI 解析的布局 bounds 映射为原生 bounds，测试缩放变化、焦点、输入与窗口关闭。
- 平台菜单：一个 GPUI 面向的操作与跨平台一致的结果语义；`Copy`/`Paste` 等用应用定义 Action；系统菜单跟踪循环运行时不要持有 GPUI 可变借用。Linux 回退依赖窗口的 `Root`。
- 每个真实后端都要在目标系统验证；`cargo check` 只检查当前 target 的条件编译不分支，不能证明原生定位、焦点或合成顺序。`NativeMenu` 需 Linux 用 GPUI 回退；Windows WebView 示例需在 GPUI 初始化前设置 `GPUI_DISABLE_DIRECT_COMPOSITION=true`。

## WebView（实验，平台相关）

- 支持 macOS（WKWebView）、Windows（WebView2）、Linux X11（WebKitGTK，需 XWayland）；Wayland 不支持。Linux 用 `gpui_kit::platform::linux(WindowingModes::X11)` 启动，且 GPUI 只连接一个显示服务器，影响所有窗口。
- 启用 `gpui-webview/gpui-fast` 与 `gpui-kit/gpui-fast` 必须成对；只有一个会编译报错。`gpui-fast` 切换的是原生合成路径，不切换后端。
- 事件/导航：初始内容 `with_url`/`with_html`；`with_on_page_load_handler` 观察 `Started`/`Finished`（Finished 不表示成功或 HTTP 状态）；`with_navigation_handler` 返回 bool 控制导航（含重定向/链接）；`with_new_window_req_handler` 处理 `window.open`；`evaluate_script`/`evaluate_script_with_callback` 向页面注入；`with_ipc_handler` 接收 `window.ipc.postMessage` 字符串，必须校验后再执行。
- 当前限制：原生 WebView 位于 GPUI 表面之上，覆盖其矩形内的 popover、dialog、menu、tooltip；Windows 与 `gpui-pre` 上 GPUI 浮层无法可靠盖住它（`gpui-fast` 的 macOS/Linux 支持延迟浮层原生合成）。`gpui-fast` 在 macOS/Linux 可把原生视图裁到容器内；`gpui-pre` 与 Windows 裁剪不会缩小页面，部分裁剪会伸出容器。需要浮层时把 WebView 放到独立窗口或避免矩形重叠。
- 焦点与生命周期：自己持有并释放 WebView；窗口关闭/隐藏时归还焦点与控制权；不要依赖 GPUI hitbox 裁剪原生像素。

## 系统通知（平台相关）

| 需求 | API |
| --- | --- |
| 窗口内即时反馈 | `window.push_notification(Notification::info(...), cx)` |
| 后台完成、应用可能在后台 | `window.push_notification(Notification::info(...).system(), cx)` |
| 同时在窗口与系统通知中心 | `...in_app_and_system()` |
| 需要 GPUI 载荷、tag 或 OS 动作按钮 | `cx.show_system_notification(SystemNotification { ... })` |

- 投递条件：macOS 必须从受信任位置的 `.app` 包运行（普通 `cargo run` 不能投递），首次请求权限并被记住；Windows 需尽早 `cx.set_app_identity(identifier, name)`；Linux 需会话 D-Bus 与 XDG 通知守护进程，当前不回撤也不按 tag 替换。
- `show_system_notification` 返回 `()`，成功只表示请求已交给适配器，不代表送达。系统权限、静音、勿扰、缺失守护进程或源窗口已关闭都不能抹掉任务结果；结果保存在应用状态中，通知只是提示回来查看。
- 系统响应处理器：`gpui_kit::init(cx)` 安装的处理器会路由 GPUI Kit 组件 tag，并忽略原始 tag；不要覆盖应用全局唯一响应处理器。点击激活需要对应窗口仍打开且路由记录仍在。
- 原始 API 响应中区分正文点击（`None`）与各 action ID；不要当作后台任务完成回调。

## 移动端（实验，平台相关）

- 当前为 iOS 嵌入路径：在创建 GPUI 应用前调用 `gpui_ios_set_embedded()` 以阻止平台另建原生窗口；通过 `set_app_callback` 注册 Rust 初始化回调并打开根；`gpui_ios_run_demo()` 后取窗口与子控制器，用 UIKit `addChild`、添加 view、`didMove(toParent:)` 完成容器托管。
- `Application::run_embedded` 返回的 `ApplicationHandle` 必须比回调和视图活得久。当前桥接整个应用生命周期只支持一个 GPUI 视图，不提供可独立销毁的多个视图或复用 collection cell。
- `layoutSubviews` 中仅当非零 bounds 变化时更新子控制器 frame，调用 `gpui_ios_layout_view` 后请求帧；在关闭隐式动画的 Core Animation 事务中同步 Metal 表面与 GPUI viewport。
- 设计与交互：让原生容器处理导航、安全区与键盘避让；避免重复标题栏或安全区 padding。对话只有一个纵向滚动所有者，TextView 在滚动区内用 `.w_full().min_w_0().scrollable(false)`。HoverCard 在触屏点按触发、点外关闭，不靠悬停；Input/Textarea 长按或双击选词；`input::set_native_touch_selection(true, cx)` 让宿主接管原生选择 UI。移动端禁用 Base 工具提示浮层，不要添加原生悬停 tooltip；按钮操作不依赖 hover。
- 平台验证：启动与后台返回、键盘显隐、viewport 尺寸变化、选择复制、滚动与触控反馈；Android 有独立 activity/surface 生命周期，仓库有示例但除聊天场景外的兼容性未建立，需单独验证。

## 自动更新

- 更新所有者在分发前确定：可写单文件便携安装可用二进制 updater；macOS `.app`/DMG 必须整体替换并验证签名；Windows Inno Setup 安装器与 Linux DEB/RPM 由安装器或包管理器负责；多文件便携包需整目录暂存更新。不要静默切换安装所有者。
- 发布契约包含：稳定应用/包身份、当前版本、更新通道、最低支持版本、是否允许降级、语义化版本比较；精确 OS + CPU 架构 + ABI/安装类型；版本、说明、产物 URL、大小、摘要/签名、HTTPS；下载后先校验摘要再验证平台签名/发布者真实性；暂存到独立位置、校验完整载荷后再替换，并定义失败恢复；不要声称能回滚除非安装器确实保留并恢复旧版本。
- 检查可启动时或定时执行，网络失败保持当前应用可用；缓存上次检查时间，避免并发检查；未经策略声明不要在后台静默安装。手动“检查更新”始终提供。
- 安装必须阻塞执行在后台线程，不能在 `render` 或点击回调中做。流程：下载暂存 → 校验（macOS 校验完整签名包，Windows 校验发布者签名/安装器）→ 由所有者安装 → 用户确认后安全重启（保存工作）；新进程启动后才报告新版本生效。测试离线/超时/坏元数据/错误目标/坏摘要/签名失败/文件锁/中断重启与回滚，保留用户数据在安装目录之外。

## 桌面打包

`cargo build --release --locked` 只产生可执行文件，不产生安装包；应用自己负责包身份、图标、外部文件、安装器、签名和发布测试。分别在每个目标平台构建与打包。

| 平台 | 便携产物 | 已安装产物 | 差异 |
| --- | --- | --- | --- |
| macOS | ZIP/tar 中的 `.app` | `.dmg` 中的 `.app` | `.app` 是目录 bundle；直接分发需 Developer ID 签名与公证；DMG 只是交付容器 |
| Windows | 含 `.exe` 与依赖文件的 ZIP | Inno Setup `.exe` 安装器 | 安装器写卸载项、快捷方式与注册；改后缀不算安装器 |
| Linux | `.tar.gz` + 资源 | `.deb` 等发行版包 | `.deb` 声明包身份、依赖、桌面入口与图标，支持包管理升级卸载 |

- 打包前盘点运行时打开的文件：自定义 `AssetSource` 用到的资源、磁盘字体及许可证、配置模板、翻译、辅助程序、许可证声明；可变用户数据放安装目录外。`include_bytes!` 资源与默认图标嵌入二进制。
- 稳定身份：可见名称、可执行名、平台包标识、更新通道与数据目录策略跨版本一致；用 `cx.set_app_identity("com.example.app", "App")` 设置 GPUI 运行时身份。新标识会被视为另一个安装或另一套设置/通知身份。
- macOS：`Contents/MacOS` 放可执行文件、`Contents/Resources` 放资源、`Info.plist` 声明 bundle id、可执行文件与版本；外部文件从 bundle 位置解析而非当前工作目录。发布版须从内到外签名嵌套代码，再用 `codesign --verify --deep --strict --verbose=2` 校验，然后制作并签名 DMG，`xcrun notarytool submit ... --wait` 需报告 **Accepted**，再 staple/validate 并在干净 Mac 上启动该文件。ad hoc 签名只用于本地。
- Windows：用 MSVC 工具链与 Windows SDK 构建；便携 ZIP 解压到新目录测试。Inno Setup 的 `AppId` 跨升级保持稳定；签名顺序是先签应用 exe 再放进 ZIP/安装器，再签 setup；Inno 卸载器嵌入 setup，如需覆盖卸载器要配置签名卸载器流程。
- Linux：`.deb` 不等于覆盖 RPM 发行版；tar.gz 需要明确安装流程。检查真实图形会话与 Vulkan 驱动是否可用，只有 loader 不能渲染。
- 记录并随产物保存 `Cargo.lock`、目标 OS、CPU 架构、应用版本与构建修订；每个发布架构分别构建。
