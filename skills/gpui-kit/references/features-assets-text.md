---
name: gpui-kit-features-assets-text
description: GPUI Kit 资源与文本：图标资产、图片、字体、i18n 与 WebAssembly 目标。
---

# 资源、字体、国际化与 Web

## 图标与资产

- `IconName`/`Icon` 来自 `gpui_kit::assets` 与 `gpui_kit::component`；使用默认图标必须用 `.with_assets(assets::Assets)` 注册默认资源，默认只含 101 个组件图标，按 `icons/<name>.svg` 查找。
- 选择额外 Lucide 图标：`gpui_kit::assets::icon_assets!(ExtraIcons, [Accessibility, AlarmClock]);`，参数是 `IconName` 变体标识，不是字符串或路径；生成的单元结构实现 `AssetSource`，未选路径返回 `Ok(None)`，拼错或不存在会编译失败。可在宏中加可见性（`icon_assets!(pub ExtraIcons, [...])`）。已依赖 `gpui-kit` 时不要再添加第二个 `gpui-kit-assets` 依赖。
- 完整目录用 `AllAssets`（1,830 个图标，嵌入增加约 1.02 MiB）；只嵌入组件图标基线 44.28 KiB。不要为了几个应用图标启用 `AllAssets`。
- 自有资源用自定义 `AssetSource`（如 `#[derive(RustEmbed)] #[folder = "./assets"] #[include = "icons/**/*.svg"] #[include = "images/**/*"]`）；`#[include = "images/**/*"]` 会嵌入该目录下所有文件，按需收窄。自定义源匹配后再回退到组件默认 `Assets`。`Icon::data` 可绕过路径查找嵌入单个 SVG，畸形 SVG 仍可能渲染失败。
- 关闭 `assets` 特性（`default-features = false, features = ["gpui-pre", "component"]`）后 `gpui_kit::assets` 不导出，图标必须由应用注册的 `AssetSource` 提供；没有源时图标为空白。
- 通过资源路径取图标用 `Icon`/`svg().path(...)`（单色、随文本颜色）；需要保留原始颜色（照片、彩色 logo、彩色 SVG）用 `img()`。
- WebAssembly 下 `Assets::new(endpoint)`/`AllAssets::new(endpoint)` 按需请求 `endpoint + "/assets/" + path` 并缓存成功响应；endpoint 不要以斜杠结尾，否则出现 `//assets/`。加载完成不会主动请求重绘，必要时再触发一次 render。

## 图片

`img(source)` 显示全彩图片；`svg()` 把单色 SVG 的 alpha 当作形状并用文本颜色填充。

| `img` 参数 | 来源 |
| --- | --- |
| URL 字符串（如 `https://...`，能解析为 URL） | 应用的 `HttpClient` |
| 其他字符串（如 `"images/a.png"`） | 已注册 `AssetSource` 的键；不会从工作目录读文件 |
| `&Path`/`PathBuf`/`Arc<Path>` | 文件系统 |
| `Arc<Image>` | 已有编码字节与 `ImageFormat` |
| `Arc<RenderImage>` | 已解码帧 |
| `Fn(&mut Window, &mut App) -> Option<Result<Arc<RenderImage>, ImageCacheError>>` | 自定义加载器 |

- 默认 `HttpClient` 对所有请求失败；URL 图片必须先 `cx.set_http_client(...)` 或 `Application::with_http_client(...)` 安装客户端；Web 可用 `WebPlatform::fetch_http_client()`（基于浏览器 Fetch）。自定义加载器在每次布局/绘制的帧里运行，加载中返回 `None` 并自行保存结果（例如 `window.use_asset`），不要每帧重新发起加载。
- 加载异步；加载中 `img()` 先按样式占位、不绘制，完成后重绘使用它的视图。`with_loading` 只在开始 200 ms 后仍未完成时替换显示，且需要 `.id(...)` 才有元素状态；`with_fallback` 在资源缺失、网络错误、非 2xx 或解码失败时显示。两者都不自动重试；失败也会缓存，重试前先移除失败缓存。
- 格式按字节检测，不靠扩展名；不支持的光栅字节按 SVG 解析并在 2 倍固有尺寸栅格化。动画 GIF/WebP 只有带 `.id(...)` 才播放，窗口失活或减少动态效果时停止。
- 尺寸：`auto` 维度在解码后按比例或固有尺寸补齐，未解码前会移动布局；给图片显式尺寸，或宽度 + `aspect_ratio(...)` 预留盒子。`object_fit` 默认 `Contain`，可选 `Cover`、`Fill`、`ScaleDown`、`None`。`.rounded()`/`.grayscale(true)` 作用在绘制结果上。
- `svg()` 的路径/尺寸/颜色：`.path("icons/check.svg")` 走资源源，`.external_path(path)` 异步读文件并缓存，`.data(bytes)` 按内容哈希缓存；**必须**设置尺寸（布局不读 SVG，固有尺寸为零），**必须**在元素自身设置 `.text_color(...)`（父级继承色不算，缺少则什么都不画）。`.with_transformation(...)` 只改变绘制，不移动布局/命中区域。组件里优先用 `Icon`。
- 解码缓存：默认 `Resource` 图片进入 App 资产缓存，按源键控，跨窗口共享，失败结果也缓存，直到 `ImageSource::remove_asset(cx)` 移除。`image_cache(provider)` 给子元素使用局部缓存（如 `retain_all("preview")` 随元素结束释放）；`img(...).image_cache(&cache)` 指定单张图片缓存。自定义 `ImageCache` 的容量必须大于同时可见图片数，否则每帧驱逐重载；移出时用 `cx.drop_image(image, Some(window))` 释放 GPU 纹理。

## 字体

- 默认 UI 字体 `.SystemUIFont` 16px；默认等宽字体 macOS `Menlo`、Windows `Consolas`、Linux `DejaVu Sans Mono`，13px。字体族按平台安装情况回退；请求的族找不到会尝试 GPUI 默认字体栈，全部失败时布局 panic。已加载但缺字形的字体会出现方框或混合字形。
- 应用级字体用 `Theme::update(cx, |theme| { theme.font_family = "Inter".into(); theme.mono_font_family = "JetBrains Mono".into(); })`；只对某元素覆盖用 `.font_family(...)`。`Theme::update` 会同步 Base 并刷新所有窗口。
- 打包字体：启动时、打开窗口前调用 `cx.text_system().add_fonts(vec![Cow::Borrowed(include_bytes!(...))]).expect(...)`，再用 `Theme::update` 选族。之后动态 `add_fonts` 会使字体解析与行布局缓存失效，但已可见窗口需 `cx.refresh_windows()` 才会用新字体重新 shaping/布局。`add_fonts` 接受真实字体文件字节（如 TTF）；CSS URL 或 WOFF2 子集可能不被接受。
- 字体或字号变化会改变换行与布局：任何测量、行高、虚拟列表行高、弹层宽高缓存都要随字体/rem/文本失效。Web 端不会枚举或加载浏览器已安装字体；首帧前注册所有用到族（`.SystemUIFont` 在 Web 映射到 `IBM Plex Sans`），主题也要指向已加载族。
- 诊断：布局首次文本 panic 时先检查 `all_font_names()` 与主/回退字体是否注册；文字样式异常时比较请求族、主题切换与文件内部族名；CJK 方框或混合字形时检查实际字形覆盖而非仅族名；字体加载后换行变化时刷新窗口重新测量。

## WebAssembly

- 目标 `wasm32-unknown-unknown`，需要支持 WebGPU 或 WebGL2 的浏览器；GPUI 先尝试 WebGPU，再回退 WebGL2。`gpui-kit` 已导出 `gpui_kit::web`。
- Web 入口是 `cdylib` 导出的函数（而非桌面 `main`）：在 Rust 中调用 `gpui_kit::platform::web_init()`，创建平台（单线程 `single_threaded_web()`），`run_embedded` 内注册字体、`gpui_kit::init(cx)`、打开唯一窗口，并保存返回的 `ApplicationHandle`（应用生命周期内保持存活）。用与 `Cargo.lock` 匹配版本的 `wasm-bindgen` 生成浏览器绑定，页面加载并调用导出的 `run`。
- 单线程构建：稳定 Rust，关闭默认特性并列出所需特性但不含 `web-threads`，使用 `single_threaded_web()`，任何静态站点可托管；后台任务与主线程共享，长计算要切片。
- 多线程构建：需要 `SharedArrayBuffer`，页面必须 HTTPS（或 localhost）并发送 cross-origin isolation 响应头（COOP/COEP）；控制台检查 `window.crossOriginIsolated === true`。缺少共享内存或 `Atomics.waitAsync` 时 GPUI 记录警告并单线程继续。
- 浏览器差异：只能有一个顶层窗口，第二窗口或重新打开会报错；无预装字体，初始族必须打包，其他字体运行时加载；键盘/IME 由隐藏 `<textarea>` 接收，浏览器与系统快捷键可能优先；URL 图片需要 `fetch_http_client`，跨域受 CORS 限制；剪贴板复制/粘贴与异步 `read_from_clipboard_async` 可用，受浏览器权限限制，同步 `read_from_clipboard` 返回 `None`；原生文件对话框、原生菜单、凭据存储、退出应用不可用，需按目标做条件代码；界面绘制在 canvas 上，GPUI 的无障碍角色/标签不暴露给浏览器无障碍树，必须给读屏用户提供 HTML 替代。
- 语法高亮：WebAssembly 上 `tree-sitter` 语言属于创建它的线程；`LanguageRegistry::singleton()` 返回当前线程注册表。8 种语法（`tree-sitter-c`、`-csharp`、`-cmake`、`-lua`、`-sql`、`-bash`、`-swift`、`-cpp`）语法 crate 尚不能为 wasm 构建，启用对应特性在 Web 上不增加语言，文本不高亮；浏览器不支持代码折叠。自定义语言注册到执行高亮的线程（单线程构建只有一个线程）。
- 资源：`Assets::new(endpoint)` 在 Web 上按需请求；不请求重绘，图标空白时检查 URL 拼接、响应与 CORS。
- 调试顺序：构建目标与 `wasm-bindgen-cli` 版本是否与锁文件一致；访问 `/gallery/` 等子路径而非站点根；响应 MIME（`.wasm` 应为 `application/wasm`）；Console 中图形初始化与 panic 信息；先注册字体与主题再开窗；CJK 是否在打包子集及 Canvas 回退策略中。

## 国际化（i18n）

- 依赖 `rust-i18n` 4.2+。应用自己的 `locales/ui.yml` 顶层 `_version: 2`；自有键放在 `gpui_component` 命名空间之外，组件覆盖放在 `gpui_component` 下（对应 crate `gpui-component` 的连字符转下划线）。组件内置键在 `Calendar.month.January` 这类完整键名下，拼写必须与内置 `ui.yml` 一致。
- 注册顺序：在 crate 根调用 `rust_i18n::i18n!("locales", fallback = "en");`；启动时先 `rust_i18n::extend!(gpui_component)`，再 `gpui_kit::init(cx)`；`extend!` 只调用一次。
- 查找优先级：应用 locale 深合并并覆盖组件内置同 locale 同键；应用缺失的键回退组件内置；新增语言可只写部分键。`extend!` 只改变组件查找，应用自己的 `t!` 仍只读应用 locale 文件，读不到组件内置键；应用文案用完整消息键，各语言自行决定词序与标点。
- 切换语言：`gpui_kit::component::set_locale("fr")`、`locale()`。语言是 GPUI 变更跟踪之外的全局状态，切换后必须 `cx.notify()`（或 `cx.refresh_windows()`）并重建已缓存菜单/标签等呈现。
- 组件本地化覆盖包括 `gpui_component` 下的 `Calendar.week.0`、`DatePicker.placeholder` 等。RTL 字符串不会自动镜像布局；切换后仍需审查布局与交互方向。CJK 字形覆盖不足会出现方框，按字体规则处理。
