---
name: gpui-kit-component-overlays
description: GPUI Component 弹出与浮层：Dialog、AlertDialog、Notification、Sheet、Popover、HoverCard、Tooltip、Menu 与 Command。
---

# 弹出与浮层

窗口通过 `gpui_kit::open_window` 创建时自动带上 `Root`，它挂载对话框、Sheet 与通知层。应用不自行渲染这些层；缺少 `Root` 时 `window.open_dialog`/`window.push_notification` 等没有宿主。浮层内的回调不要携带打开它的 `cx` 越过异步边界或到子控件里使用，应闭包数据并在浮层回调参数中取当前 `cx`。

## Dialog 与 AlertDialog

### Dialog

导入 `component::dialog::{Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter}`；命令式打开：`window.open_dialog(cx, |dialog, _, _| dialog.title("Welcome").child("..."))`（`WindowExt`）。

- 窗口的 `Root` 自动挂载渲染对话框，应用视图不要自己画浮层。宽度不超过视口；已能放下的对话框保持请求尺寸与默认位置；`.centered()` 垂直居中替代 `margin_top`。默认入场 `DialogEntrance::SlideDown`，可 `.entrance(DialogEntrance::None)` 等。
- 常用选项：`.overlay(bool)`（默认显示背景）、`.overlay_closable(bool)`（默认 true）、`.keyboard(bool)`（默认 true，Escape 关闭）、`.close_button(bool)`（默认 true）、宽度 `.w(px)/.width(px)`、`.max_w(px)`、`margin_top(px)`；可滚动内容用可滚动容器，不要依赖对话框自身溢出。
- 声明式 API：`Dialog::new(cx)`（不再要求 window 参数），`.trigger(element)` 打开触发元素，`.content(builder)` 用构建闭包而非预构建 `DialogContent`；构建器只应构造简单内容，不要在 `content` 闭包里创建 Entity 或执行重活。配套 `DialogHeader`/`DialogTitle`/`DialogDescription`/`DialogFooter` 保持语义结构与一致外观；始终提供标题与说明，动作放 Footer。
- 打开/关闭：`window.close_dialog(cx)` 关闭顶层；`window.active_dialog(cx)` 返回顶层 `DialogId`，存下自己的 id 并只在它仍是顶层时关闭。嵌套对话框从上层开始关闭；Escape 关闭顶层；点击背景是否关闭遵循 `overlay_closable`。
- 构建器生命周期与初始焦点：打开后构建内容并转移焦点，不要假设内容 Entity 在关闭后仍被对话框持有；对话框内表单的 `InputState` 由应用或对话框生命周期正确管理。避免从 `render` 打开/关闭对话框，使用事件处理器或 `defer`。

### AlertDialog

导入 `component::dialog::{AlertDialog, DialogAction, DialogClose}`、`WindowExt`；声明式：`AlertDialog::new(cx).trigger(Button::new("show").outline().label("Show")).content(|content, _, cx| content...)`；命令式用 `window.open_alert_dialog(cx, |alert, _, _| ...)`。

- 与 Dialog 的差异：默认不能点击背景关闭（可 `.overlay_closable(true)`）、默认无关闭按钮（可 `.close_button(true)`）、Footer 按钮居中（Dialog 右对齐）、API 简化聚焦确认与警告。
- 常用方法：`.title(...)`、`.description(...)`、`.icon(...)`、`.confirm()` 显示 OK/Cancel、`.ok_text(...)`（默认 `"OK"`）、`.ok_variant(variant)`（默认 `Primary`）、`.cancel_text(...)`（默认 `"Cancel"`）、`.cancel_variant(...)`、`.button_props(props)` 只覆盖给定 Button 属性、`.show_cancel(bool)`（默认 false）、`.width(px)`（默认 448px）、`.overlay_closable(bool)` 默认 false、`.close_button(bool)` 默认 false、`.keyboard(bool)` 默认 true、`.entrance(DialogEntrance)` 默认 `SlideDown`、`.centered()`、`.on_ok(callback)`、`.on_cancel(callback)`、`.on_close(callback)`。`on_ok`/`on_cancel` 返回 `true` 关闭，返回 `false` 阻止关闭。
- `DialogAction` 与 `DialogClose` 包装按钮，点击时分别派发 `Confirm`/`Cancel`、调用 `on_ok`/`on_cancel`；回调返回 `true` 关闭（`DialogClose` 无回调时默认关闭），返回 `false` 保持打开；无需手动 `close_dialog`。需要自定义按钮时用 `DialogAction`/`DialogClose` 包装，而不是手动关闭。
- 初始焦点与 Enter：默认 Primary OK 且 `show_cancel` 默认时 OK 获焦、Enter 确认；当 `ok_variant` 不是 Primary（如 `Danger`）时 Cancel 获焦；对话框主体中的控件在 Footer 之前获焦；Escape 始终关闭。破坏性确认用 `ButtonVariant::Danger` 与清晰标题/描述。

## Notification 与 Sheet

- `notification::{Notification, NotificationType}`、`WindowExt`：`window.push_notification("message", cx)` 或 `Notification::new().message("...").title(...)`；类型 info/success/warning/error；可设自动隐藏、单个通知 `timeout(Some(duration))` / `timeout(None)`（默认 5 秒；系统通知时长由 OS 决定）；默认位置右上角，可设全局默认或单个通知位置；支持操作按钮、点击回调、自定义内容、唯一通知 ID（相同 ID 替换而不是堆叠）、`on_close`、系统通知模式（默认 `InApp`，可选系统通知中心或两者；规则见系统通知文档）。Root 自动挂载通知层。
- Sheet：导入 `component::{WindowExt, Placement}`；`window.open_sheet(cx, |sheet, _, _| sheet.title("Navigation").child("..."))`。默认从右侧打开；可设 `Placement`（左/右/上/下）；支持自定义尺寸、表单内容、背景/可关闭选项、可调整大小、自定义边距定位、列表内容、关闭事件与导航场景；Root 自动挂载。最多一个 Sheet 与对话框栈分层关闭：Escape 先关顶层对话框再关 Sheet。

## Popover、HoverCard 与 Tooltip

- `popover::Popover`：`Popover::new("basic-popover").trigger(Button::new("trigger").outline().label("Click me")).child("...")`；任何 `Selectable` 元素（如 Button）可作触发器，任何 `RenderOnce`/`Render` 可作为内容，`.child(...)` 直接加子元素；支持自定义定位、保留在面板内、右键弹出、样式、默认打开、受控 `open`（必须同步更新 `on_open_change`，否则不一致）、自定义触发器、手动关闭。**`content` 回调在每次渲染浮层时运行**：不要在回调中创建新元素/Entity 或做重活；Escape/外部关闭并归还焦点，只有内容需要时才移动焦点。
- `hover_card::HoverCard`：`HoverCard::new("basic").trigger(div().child("Hover over me").text_color(cx.theme().primary).cursor_pointer().text_sm()).child(...)`；悬停/键盘焦点展示富内容，支持用户资料预览、自定义延迟与定位、内容构建器、样式；`HoverCardState`/`HoverCard` 方法控制状态与定时；触屏上点按触发与关闭、点外关闭，不靠悬停打开。关键信息不能只存在悬停卡片中。
- `tooltip::Tooltip`：需要 Root。简单用法：`div().child("Hover me").id("basic-tooltip").tooltip(|window, cx| Tooltip::new("This is a helpful tooltip").build(window, cx))`；具体内容用 `Tooltip::element(builder)`、`Tooltip::new(text)`、`.action(action, context)` 显示快捷键信息、`.key_binding(kbd)` 手动快捷键、`.build(window, cx)`。内置触发方法：`.tooltip(text)`、`.tooltip_with_action(text, action, context)`、`.tooltip_show_delay(duration)`、`.tooltip(closure)`（支持 `Button`、`div` 等有内置 tooltip 支持的元素）。样式：背景 `theme.popover`、文本 `popover_foreground`、边框、中等阴影、6px 圆角、系统 UI 字体。
- Tooltip 换行陷阱：GPUI 按 min-content 布局工具提示，连续文本不换行；只有布局已知确定宽度时才换行。自定义视图没有 `Tooltip` 时需设确定 `w(...)`；仅 `max_w` 只在根不是 flex 容器时有效，flex 行中文本还需 `min_w_0()`；短文本可按 `window.text_system().shape_line` 测宽加内边距并设上限。提示显示延迟有窗口级共享宽限期，不能按触发器单独覆盖；直接调用 GPUI `.tooltip()` 绕过这些设置，改用 `.tooltip_show_delay()`。移动端 Base 工具提示浮层被禁用，不要给触屏操作添加悬停提示；仅图标控件用 tooltip 作为可访问名称的补充，但 tooltip 不是关键信息的唯一位置。

## Menu

`component::{menu::{PopupMenu, PopupMenuItem, ContextMenuExt, DropdownMenu}, Button}` 与 `actions, Action`。菜单项优先关联 `Action`，可自动展示快捷键并接入键位系统；不想用 Action 时用 `item` 方法配 `PopupMenuItem` 的 `on_click` 直接回调。

- 上下文菜单：`div().id("my-element").child("Right click me").context_menu(|menu, window, cx| menu.menu("Copy", Box::new(Copy)).menu("Paste", Box::new(Paste)).separator().menu("Delete", Box::new(Delete)))`；构建闭包每次菜单打开时运行一次（在触发事件分发之后），打开后的菜单不会重建；闭包不添加任何项时不打开菜单。右键或焦点内 Shift+F10 触发。
- 下拉菜单 `DropdownMenu`、锚定位置、图标、禁用项、勾选态（默认勾选图标在左，若有图标则替换图标）、分隔符、分组标签、链接项、自定义元素、快捷键、子菜单（含图标）、可滚动菜单、菜单尺寸、Action 上下文；子菜单悬停展开并管理嵌套关闭与焦点恢复。
- 键盘：上下导航项、Home/End 首尾、左右进入/退出子菜单、Enter/Space 激活、Escape 关闭、Tab 关闭并把焦点移到下一个元素。禁用项跳过激活。
- 分组相关项、统一图标与顺序（常用在前）；菜单不是唯一入口时，主操作保留可见按钮/快捷入口。

## Command

`command::{Command, CommandEntry, CommandGroup, CommandItem, CommandState}`：命令面板，提供可过滤的命令与快捷动作列表。通过 `actions!` 定义动作并在初始化时绑定键位（如 `KeyBinding::new("cmd-p", OpenProfile, Some("Command"))`），在弹窗/对话框或内联使用；支持无搜索的快捷动作、回调与 Action、动态条目、搜索、可访问搜索名、自定义行与虚拟化、滚动回弹。与 Menu 一样，优先关联 Action 以统一键位、标签与行为；命令项需要稳定身份与清晰启用条件。
