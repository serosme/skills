---
name: gpui-kit-features-testing
description: GPUI Kit 质量保障：测试层级与 API、无障碍语义、应用驱动（driver）与 FPS 监控。
---

# 测试、无障碍、驱动与性能监控

## 测试层级

| 层级 | 工具 | 适用 |
| --- | --- | --- |
| 纯逻辑 | 普通 Rust `#[test]` | 数据转换、校验、状态迁移、几何、解析、排序 |
| GPUI 上下文测试 | `#[gpui_kit::test]` + `TestAppContext` | Entity、Action、订阅、异步任务，需要时创建窗口 |
| UI 集成测试 | `gpui_kit` 的 `test-support` 特性 + 测试辅助 API | 渲染生产 View，派发真实指针/键盘/焦点/布局事件并断言控件状态与结果 |
| 离屏渲染 | 独立离屏渲染器 | 像素/渲染检查；不替代原生窗口与平台集成测试 |
| 真实窗口驱动 | `gpui_kit::driver` | 查看运行中应用，执行点击、输入、截图、录屏 |

- 测试模块中显式导入所需类型（如 `use gpui_kit::{TestAppContext, Window};`）；`use gpui_kit::*;` 会导入 GPUI 的 `test` 宏并遮蔽 Rust 原生 `#[test]`。
- UI 测试属于 `gpui-kit` 的 `test-support` 特性；在 `[dev-dependencies]` 中启用，不要为普通构建打开。应用普通依赖与测试依赖必须解析到同一来源与版本。UI 测试可观察原生属性因控件而异，选择稳定目标：按钮看无障碍标签与焦点范围，Input 看非敏感值/标签/焦点范围，Checkbox/Switch/Toggle/Radio 看 checked/selected 与标签，Tree/Table/DataTable/DatePicker/Menu 等看原生角色与状态。
- 交互 API（`use gpui_kit::test::TestWindowExt;`）：
  - `window.find(id)`、`try_find(id)`、`find_all(id)`：要求最近一次完成帧的 `ElementSnapshot`；找不到会带已注册路径与诊断 panic；`find` 要唯一，重复时用 `within` 限定父级；`find_all` 按 bounds 原点 y 再 x 排序，包含不可见注册。
  - `click`、`click_at`、`click_with_modifiers`、`click_with_options`（可组合 offset、button、次数、修饰键）、`right_click`、`double_click`、`hover`、`scroll`、`drag_to`、`drag`、`press`、`input`。指针操作使用原生命中测试；被裁剪或遮挡目标不会收到点击。
  - `press` 走 GPUI 按键解析并完成帧；`input` 按字符输入到当前焦点，不自动聚焦也不替换整值；命令按键（含 Enter）不应通过 IME 注入换行文本。
  - 测试必须在查询前 `window.render_frame(cx)`；外部/排队工作用 `wait_for` 等待（在 `update_window` 之外等待），不要在窗口更新闭包里忙等或强制定时器。快照是不可变帧事实，状态变化后要重新查询。
  - 焦点被观察后才能用 scoped 查询/输入；`focused()` 在检测到绑定未观察时 panic。禁用控件仍接收真实事件，外观/逻辑必须在测试中体现。
- 事件与无障碍查询用 `gpui_kit::test::{TestQueryExt, TestEventExt}`；文本组合（IME）测试用 `TestInput` 桥接显式 `InputHandler`。
- 断言同时检查可见状态与状态所有者（`profile.read(cx)` 等），避免仅标签变化而模型未变仍通过。覆盖语义契约：指针/键盘激活、受控值变化、禁用行为、焦点移动、事件次数与顺序、稳定身份、空/失败状态。为可复现 bug 先写回归测试。
- CI：在测试包运行 `cargo test --test ui --locked` 等目标；启用 `test-support` 的完整套件用 `cargo test -p gpui-kit --features test-support --locked`，渲染测试单独 `cargo test -p gpui-kit --features test-support --test rendering --locked`。
- 常见问题：`find` 无匹配检查 `test-support`、控件 ID 或 `.test_support()` 与初始 `render_frame`；查询歧义用 `within`；状态旧值重新取快照或 `wait_for`；不可见点击目标检查裁剪与浮层顺序。

## 无障碍

- 优先用语义控件，它们自带角色、名称、状态与指针/键盘/辅助技术激活路径：

| 控件 | 无障碍契约 |
| --- | --- |
| `Button`、`Link` | Button/Link 角色、名称、激活；应用命令用 Button，外部资源用 Link |
| `Checkbox`、`Switch`、`Toggle`、`Radio` | 各自角色与 checked/toggled 状态；Checkbox 还报告 mixed |
| `Input` | 文本输入角色（按内容类型）、名称、非敏感值、可用时的 `SetValue`；`SetTextSelection` 定位光标/选区；掩码与密码值不暴露 |
| `Select` | ComboBox 角色、名称、已提交值、展开状态与可访问激活路径 |
| `Tab`、tab list | Tab/TabList 角色、选中状态与（提供时）集合位置 |
| `Slider`、`Progress` | 名称、数值与范围；Slider 支持可访问 Increment/Decrement；不确定的 Progress 不报告值 |
| `Table` | Table/行/表头/单元格角色与索引/数量；Table 根必须命名 |
| `Label` | Label 角色与文本值；掩码与空标签无节点；循环创建的标签要各自 `.id(...)` |

- 命名：可见标签的按钮默认以标签为名；仅图标按钮必须显式命名（`Button::accessibility_label(...)`、`Input::aria_label(...)` 或 `div().aria_label(...)`）。可见表单标签与相邻输入框不会自动建立名称关系；placeholder 只作回退。工具提示不能替代无障碍名称。名称应具体到操作，动作变化时同步更新。
- 状态与关系：自定义节点用稳定 `.id(...)` + 有意义 `.role(...)`（`Role::GenericContainer` 会从无障碍树过滤）；`.aria_label`、`.aria_description`、`.aria_selected`、`.aria_expanded`、`.aria_toggled`、`.aria_value`、`.aria_numeric_value` 及范围/集合属性从同一模型更新并 `cx.notify()`。`.aria_keyshortcuts(...)` 只报告快捷键，仍需真实绑定与处理器。
- `div` API 没有通用 `.aria_disabled(...)`；Base 控件会在禁用时阻止焦点与激活，但不保证每个节点都有原生 disabled 属性，实际禁用行为必须验证。`.role(...)` 或 `.focusable()` 不等于键盘命令；`track_focus` 提供焦点路径并声明 Focus 动作，仍需键盘/点击处理。
- 复合控件可让祖先持有焦点、当前子项标 `.aria_active_descendant()`（仅祖先实际有焦点时生效，子项需有 ID 与角色）；优先用内置 Select/Menu/List 行为。不要推断存在 `aria-labelledby`/`aria-describedby`/`aria-controls` builder；`Table` 可见 caption 不会自动命名根，要显式设置根 `.accessibility_label(...)`。`accessibility_id(...)` 是平台自动化标识，不替代 `.id(...)` 或名称。
- 状态播报：`Role::Status` 只描述节点，不保证读屏器播报变化。需要主动播报时用 `gpui_kit::component::live_region::LiveRegion::new("status-id", text)`；它写 AccessKit `live` 属性并作为唯一文本节点，默认 polite，`.assertive()` 用于阻塞当前任务的错误；文本变化或首次以非空文本出现时播报，相同文本重复设置不播报；保持 ID 稳定，空文本不播报。可隐藏（`.absolute().size_0().overflow_hidden()`）只播报不显示。
- 自定义 `Element` 只在贡献带 ID 角色时由 GPUI 调用 `write_a11y_info`；`a11y_role()` 等可提供语义，`a11y_synthetic_children`/`A11ySubtreeBuilder` 可添加虚拟子节点（键盘、命中、焦点、动作仍需实现者自管）。自定义交互控件若只注册指针点击，不会自动获得键盘或辅助技术激活；优先改用标准 Button，或完整实现跟踪焦点、键盘激活、正确角色与可访问动作；不要重复注册 `AccessibleAction::Click` 导致命令执行两次。
- 验证：无头 `ElementSnapshot` 只读取 GPUI 产出的 AccessKit 属性，不验证平台适配器、读屏播报或像素。验收须包含仅键盘流程、真实辅助技术（角色/名称/值/状态/动作/播报）、状态切换（空、非法、禁用、浮层焦点返回）、呈现（缩放、焦点对比度、裁剪、减少动态效果、不靠颜色单独传达状态）。`.test_support()` 仅让自定义节点可被测试辅助发现，且需要 `test-support`；运行时布局不变。

## 应用驱动（driver）

- 启用条件三者同时满足：开启 `driver` 特性；构建带 debug assertions（`cargo run`/`cargo build` 默认）或开启 `driver-in-release`；环境变量 `GPUI_KIT_DRIVER=stdin` 或 `socket:<path>`。`driver-in-release` 也会启动，仅用于受信任机器上的内部构建，绝不随公开发布包提供。
- 仅 `gpui_kit::open_window` 打开的窗口可被驱动；直接 `cx.open_window` 不列出。每次给 `window` 输入时元素仍需向 `gpui_kit::test` 报告（测试辅助可发现性）。
- 通过 `stdin` 每行一条命令，或 `socket:<path>`（Unix socket；Windows 为命名管道 `socket:C:\...`，只允许一个客户端）。失败返回 `{"ok":false,"error":"..."}`。
- 命令：`windows`、`target <id|title>`、`find <selector>`、`move`、`click <target> [left|right|middle] [count=N] [mods=cmd,shift]`、`down`、`up`、`drag <from> [to] <to> [steps=N] [duration=ms] [mods=…]`、`scroll <target> <dx> <dy> [pixel|line]`、`key <keystroke>…`（`secondary-shift-p`、`enter`、`escape`）、`type [delay=ms] <text>`（双引号内 `\n` 为 Enter）、`wait <ms>`、`frame [n]`、`screenshot <file.png>`、`record start <file.mp4|gif> [fps=N]` / `record stop`（依赖 `ffmpeg`，默认 30 fps）、`resize <w> <h>`、`appearance light|dark`、`foreground on|off`、`quit`。
- 选择器：`id:save`（已观察元素的 `ElementId`）、`label:Save`（精确无障碍标签）、`role:button`（角色忽略大小写与 `-`/`_`/空格）、`within=dialog`、`nth=N`（0 基，从上到下再从左到右）。只有报告给 `gpui_kit::test` 的元素可被找到。
- 环境变量：`GPUI_KIT_DRIVER_FOREGROUND=1` 或 `foreground on` 允许激活应用（默认不激活，驱动输入仍可达）；`GPUI_KIT_DRIVER_SIZE=1200x800` 设置新窗口请求尺寸。
- 平台与限制：三平台均支持输入/查找/窗口与 `socket`；截图录屏 macOS Metal、Linux WGPU、Windows D3D 11。驱动事件在系统自身处理之后送达 GPUI，不测试平台键鼠翻译、IME 组合、原生菜单或 WebView 内容；真实指针移动仍产生悬停；Linux 不阻止激活，Windows 自定义平台或直接 Win32 可绕过激活策略；从不激活的窗口显示非活动外观（如依赖 `is_window_active()` 的焦点环）；`appearance` 需要 `component` 特性。
- 安全：截图/输入/控制权限等同控制进程；`socket` 仅用于可信机器；发布版不要启用 `driver-in-release`。

## FPS 监控

- `gpui-fps` 是独立性能 HUD，依赖的父元素需 `relative()`，HUD 自身绝对定位；`fps_monitor()` 默认固定右上角，可用 `.anchor("bottom_left")` 等已有锚点词汇移动；HUD 自身承担呈现，不应用普通样式、子元素或交互状态。
- 平铺口径：`MAX FPS` 默认是 `1 / 平均 FRAME` 并被平台询问到的显示刷新率封顶，只估计绘制吞吐，不含呈现与 GPU 完成；`FPS` 由最近 present 时间戳推断实际呈现节奏。120 Hz 是约 8.33 ms 的帧预算，不是持续刷新承诺；`FRAME` 小于 8.33 ms 也只衡量一帧的一部分工作，布局/prepaint/paint/平台呈现另计。
- 模型层次：Entity 状态跨帧保留；`Render`/`RenderOnce` 在需要的渲染通道重建元素描述；GPUI 可复用缓存视图、键控元素状态与提交绘制。`RenderOnce` 不表示每显示帧运行一次。
- HUD 行：`INTERVAL`（present 平均间隔，等于 1/FPS；与 MAX 差距大常是空窗而非慢）、`FRAME`（平均 `Window::draw` 耗时，判断卡顿先看它）、`P95`（慢尾耗时）、`DROP`（超预算帧占比）、`INV`（一帧合并的失效次数，远大于 1 说明重绘请求多于可处理能力）、`GPU`（平台提供每进程计数时显示）、`CPU`（100 为一核满载，跨核可超过 100）、`MEM`（平台归因内存，各平台口径不同）。
- 诊断：先记录显示、窗口尺寸、构建配置与预热时间，再与预算对比 `FRAME`；区分 `INTERVAL` 增长（空窗、节流、动画请求）与 `FRAME` 增长（布局/绘制/回调工作量）；用 `INV` 判断是否重绘太频繁。首次几帧及刚开窗的读数不测量。采样窗口按时间或容量默认值控制，`capacity()` 可调整。
- 应用侧性能规则：不在 `render` 中改状态或无条件 `notify`；只通知最窄的拥有者 Entity；长集合虚拟化；不为了闭包克隆大文本/大集合；先测量后加缓存并保证失效路径明确；限制动画工作并遵守减少动态效果。
