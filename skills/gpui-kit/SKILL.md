---
name: gpui-kit
description: GPUI Kit（基于 GPUI 的 Rust 桌面 UI 框架）开发指南。用于编写或修改 gpui-kit 应用与组件，覆盖初始化与 Root、Entity/Context/Render/RenderOnce 状态模型、Styled 布局与主题、Action/KeyBinding/Focus、gpui-base 无样式原语、gpui-component 75+ 组件、gpui-shell JavaScript 扩展宿主，以及测试、无障碍、WebAssembly 与打包约束；也用于排查渲染、焦点、异步任务、滚动与组件选型问题。
disable-model-invocation: true
---

# GPUI Kit

GPUI Kit 是构建 macOS、Windows、Linux 原生桌面应用的 Rust 框架，统一入口为 `gpui-kit` crate。它把四层打包在一起：底层 GPUI（`gpui-pre` 快照）、无样式交互基础 `gpui-base`、75+ 主题化组件 `gpui-component`，以及可选的 JavaScript 扩展宿主 `gpui-shell`。上游文档对应 `gpui-kit` 1.2.0，要求 Rust 1.100+。

文档成熟度：未标记为 Stable；`Preview` 的 API 与边界仍可能变化；`Experimental` 存在已知缺口；`Platform-dependent` 随操作系统或目标不同。

先按任务读取下方对应参考，再改代码；每条规则只在所属参考文件中维护。涉及当前签名与默认值时，以已安装 crate 的源码或生成的类型声明为准。

## 参考索引

### 核心（gpui-kit 与 GPUI）

| 主题 | 说明 | 文件 |
| --- | --- | --- |
| 应用架构与启动 | 分层、bootstrap、`Root`、特性组织、后端选择与命名约定 | [core-app](references/core-app.md) |
| 状态与生命周期 | `Entity`、`Context`、`Render`/`RenderOnce`、通知与事件、`Global`、`Task`、视图缓存 | [core-state](references/core-state.md) |
| 样式与布局 | `Styled` 方法族、主题令牌、rem 缩放、flex/滚动陷阱、几何与颜色 | [core-styling](references/core-styling.md) |
| 交互与命令 | `Action`、`KeyBinding`、键位上下文、`Focus`、Event、`ElementId` | [core-events](references/core-events.md) |
| 渲染管线 | `Element` 三阶段、自定义绘制、`TextSystem`、动画与 Motion、`SharedString` | [core-rendering](references/core-rendering.md) |
| 窗口与平台能力 | 窗口 API、多窗口、原生扩展、WebView、系统通知、移动端、自动更新、桌面打包 | [features-window-platform](references/features-window-platform.md) |
| 资源与文本 | 图标资产、图片、字体、i18n、WebAssembly | [features-assets-text](references/features-assets-text.md) |
| 质量保障 | 测试、无障碍、应用驱动、FPS 监控与性能判读 | [features-testing](references/features-testing.md) |
| 设计规范 | 桌面交互、主题与布局、界面文案、组件语义与评审清单 | [best-practices](references/best-practices.md) |

### GPUI Base（`gpui-base`，无样式基础层）

| 主题 | 说明 | 文件 |
| --- | --- | --- |
| 基础层总览 | 初始化与令牌、`Motion`、`VirtualList`、`Dock`、`History`、`Plot`、`TextView`、文本选择 | [base-systems](references/base-systems.md) |
| 原语目录 | 40 个无样式交互原语的 import、状态归属、关键约束与无障碍要求 | [base-primitives](references/base-primitives.md) |

### GPUI Component（`gpui-component`，主题化组件）

| 主题 | 说明 | 文件 |
| --- | --- | --- |
| 基础组件 | 按钮、复选框、开关、滑块、标签、头像、消息、问答、附件、空状态、文本展示等 | [component-basic](references/component-basic.md) |
| 表单组件 | 输入框、文本域、编辑器、选择器、组合框、数字输入、日期时间、颜色选择、表单、日历 | [component-forms](references/component-forms.md) |
| 布局与容器 | `Root`、主题、侧边栏、工具栏、标题栏、状态栏、设置页、可调整面板、滚动容器 | [component-layout](references/component-layout.md) |
| 数据与高级组件 | 图表、数据表、`Tree`、`List`、`VirtualList`、`Dock`、网格布局、标签页、`Diff` | [component-data](references/component-data.md) |
| 弹出与浮层 | `Dialog`、`AlertDialog`、`Notification`、`Sheet`、`Popover`、`HoverCard`、`Tooltip`、`Menu`、`Command` | [component-overlays](references/component-overlays.md) |

### GPUI Shell（`gpui-shell`，JavaScript 宿主，Preview）

| 主题 | 说明 | 文件 |
| --- | --- | --- |
| 应用开发 | 视图与元素、样式、状态、异步、浮层、Dock、清单与能力、CLI | [shell-app](references/shell-app.md) |
| 宿主与运行时 | 依赖包、`HostModule`、Rust 托管、性能计数器、引擎边界、脚本应用打包 | [shell-host](references/shell-host.md) |
