---
name: gpui-kit-core-app
description: GPUI Kit 应用架构、启动顺序、Root、入口 crate、后端选择与特性组织规则。
---

# 应用架构与启动

## 层次与依赖方向

| Crate | 职责 | 何时依赖 |
| --- | --- | --- |
| `gpui-kit` | 统一入口（`use gpui_kit::*;`），打包 GPUI、Base、Component 与默认图标 | 应用默认依赖 |
| `gpui-component` | 75+ 主题化组件、主题、表格、Dock、代码编辑器 | 需要成套桌面 UI |
| `gpui-base` | 无样式行为、焦点、浮层、虚拟列表、动画、令牌 | 自建设计系统 |
| `gpui-shell` | 沙箱化 JavaScript 扩展宿主 | 需要脚本插件或纯 JS 应用 |
| `gpui` | 渲染、布局、Entity、窗口运行时；由 `gpui-kit` 重导出 | 通过 `gpui-kit` 使用 |

依赖只向下：应用壳与特性组织窗口；特性 crate 封装能力模型、服务、View、命令、对话框；`gpui-component` 提供通用主题 UI；`gpui-base` 只提供行为与几何，不依赖 Component 主题。不要在 `gpui-base` 中引入产品视觉，也不要让可复用组件依赖应用页面。

## 启动顺序

```rust
application().with_assets(assets::Assets).run(|cx| {
    init(cx);
    open_window(WindowOptions::default(), cx, |window, cx| {
        cx.new(|cx| Workspace::new(window, cx))
    })
    .detach_and_log_err(cx);
});
```

- `application().with_assets(assets::Assets)` 创建桌面应用并注册默认图标资源；不含 `assets` 特性时图标为空，需要注册自己的 `AssetSource`。
- `gpui_kit::init(cx)` 只调用一次，初始化 GPUI Kit 各层、组件主题、组件键位与通知响应处理器；必须在创建组件视图与打开窗口之前调用。
- `open_window` 创建 GPUI 窗口，并把构建闭包返回的 `Entity<V>` 包进 Base `Root`；不返回 `Root` 本身。它返回一个任务，解析为 `(AnyWindowHandle, Entity<V>)`；任务在完成前被丢弃会取消打开请求。
- 后续如需更新窗口，用 `AnyWindowHandle::update(cx, ...)` 并检查 `Result`，窗口关闭后更新会失败。`Entity` 只选择状态，不选择窗口；多窗口时用窗口句柄定位具体窗口。
- 内容视图通过 `cx.new` 创建，`open_window` 的构建闭包只会运行一次；不要在其中或 `render` 中重复创建内容 Entity。

## Root 的职责

`Root` 是每个 GPUI Kit 窗口的 Base 根视图，`open_window` 始终创建它。它负责窗口级叠加层与协调：对话框、Sheet、通知、工具提示/菜单层、模态焦点陷阱与焦点恢复、窗口范围文本选择。降级或自建窗口时应把 `Root` 放在内容第一层，而不是给页面再套一个 `Root`。应用只调用 `window.open_dialog`、`window.open_sheet`、`window.push_notification`，不手动挂载这些层。

`Root` 还提供 `window.set_rem_size(cx.theme().font_size)`，把主题基础字号变成应用 rem 缩放基准。

## 后端与版本

- `gpui-kit` 要求 Rust 1.100+。上游文档对应 `gpui-kit` 1.2.0。
- 默认使用固定快照 `gpui-pre-*`（上游 GPUI），应用只需依赖 `gpui-kit`，不要单独覆盖各个 `gpui-pre-*` crate 的版本。
- 可选启用 `gpui-fast` 特性切换到 GPUI Fast 后端（渲染性能敏感时）；不要在同一应用中混用两套后端类型。仅依赖 `gpui-base` 时也要保持后端一致。
- 仅直接依赖 GPUI、不经过 `gpui-kit` 时，macOS 文本渲染才需要额外的 `font-kit` 配置；`gpui-kit` 项目不要添加 `features = ["font-kit"]`。
- 默认特性包含 `component` 与 `assets`。可用 `default-features = false, features = ["gpui-pre", "component"]` 关闭内置图标；Wayland-only Linux 可用 `default-features = false, features = ["component", "assets"]` 去掉 X11 依赖。

## 按能力组织大型应用

推荐按特性 crate 拆分，每个特性拥有模型 `Entity`、服务、View、命令、对话框与工作流：

```text
crates/
├── app/            # 组合窗口与特性，尽量不含特性逻辑
├── workspace/      # 模型、命令、视图、对话框及 lib.rs 公共边界
├── search/
├── settings/
└── shared/         # 有明确所有权与公共契约的稳定能力
```

- 不要按实现角色拆成全局 `models/`、`views/`、`modals/`、`commands/` 目录。
- 特性边界只暴露刻意公开的 Entity 类型、小型句柄、领域 ID、命令、事件或接口；模型字段与实现模块保持私有。
- 同一特性内部把克隆的 `Entity<T>` 句柄传给协作方，避免复制大集合；子 Entity 由父级强拥有，回指父级用 `WeakEntity<T>`。
- `Global` 只用于真正跨窗口/跨特性的设置、服务或注册表；模型数据留在特性 Entity 中，不要因为传参麻烦就提升为全局。
- 特性可依赖稳定共享能力与 UI 基础，不可依赖壳或兄弟特性的私有模块；需要跨特性调用时显式单向依赖，或把真正共享的契约下沉。避免循环依赖与万能 `shared` crate。

## 类型与命名约定

- 值型控件用名词：`Button`、`Checkbox`、`Tab`；长期行为模型用 `<Control>State`：`InputState`、`TableState`；命令式共享句柄用 `<Control>Handle`；事件用 `<Control>Event`。
- 动作名用动词或意图名词（`Confirm`、`SelectNext`）；渲染回调用 `render_<part>`；回调注册用 `on_<event or intent>`。
- 布尔读取器用 `is_<adjective>` / `has_<noun>`；新 API 的构造/替换用 `with_<field>`，原地修改用 `set_<field>`；零基内部下标用 `ix`。
- 领域词不混用：`selected`（持久选中）、`focused`（键盘焦点）、`hovered`（指针）、`confirmed`（激活结果）；`open/close` 用于浮层，`show/hide` 用于临时呈现，`expand/collapse` 用于结构；`disabled`、`readonly`、`loading` 含义不同；`placement` 是方位策略，`position` 是已解析几何。
- UI 文案使用书面、简洁的界面语言：英文默认句首大写（`Reset layout`），按钮文案用短动词描述结果（`Save`、`Delete`、`Discard changes`），确认框标题直接写决定与范围，正文只补充新信息。
