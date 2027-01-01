---
name: gpui-kit-component-layout
description: GPUI Component 布局与容器组件：Root、Theme、Sidebar、Toolbar、TitleBar、StatusBar、Settings、Resizable、Scrollable、GroupBox、DescriptionList。
---

# 布局、容器与主题

## Root 与 Theme

- `component::Root` 是 Base `Root` 的再导出，`gpui_kit::open_window` 自动创建并包裹应用内容。每个窗口一个 `Root`，不要给页面嵌套第二个。它始终在内容之上挂载对话框、Sheet 与通知层；应用只调用 `window.open_dialog`、`window.open_sheet`、`window.push_notification`。关闭窗口保护用 `window.on_window_should_close`，全部窗口关闭后退出用 `cx.windows().is_empty()` 配 `cx.quit()`。
- 组件通过 `use gpui_kit::component::ActiveTheme as _;` 读取 `cx.theme()`（需要 `App`/组件上下文）；`cx.theme().primary` 等为兼容的纯色 `Hsla`，完整解析令牌在 `cx.theme().tokens.<role>`：`.color` 是代表纯色，`.background` 是 `Background`，可含 CSS 风格两停靠点线性渐变（`linear-gradient(135deg, #4F46E5, #06B6D4)` 等，支持主题颜色名与百分比）。修改全局主题用 `Theme::update(cx, |theme| ...)` 或 `Theme::change(...)`，不要直接改 `Theme::global_mut` 的局部字段。
- 主题注册表：`ThemeRegistry` 提供 20+ 内置主题；可从 `./themes` 目录加载并监听，按主题名查表后 `Theme::update(cx, |current| current.apply_config(&theme))`：

```rust
ThemeRegistry::watch_dir(PathBuf::from("./themes"), cx, move |cx| {
    if let Some(theme) = ThemeRegistry::global(cx).themes().get(&name).cloned() {
        Theme::update(cx, |current| current.apply_config(&theme));
    }
})?;
```

- 基础字号、语义令牌、间距与明暗规则见核心样式文档。

## 导航与窗口框架

- `description_list::{DescriptionList, DescriptionItem, DescriptionText}`：键值对详情。`DescriptionList::new().item("Name", "GPUI Kit", 1)`，`DescriptionItem::new("Name").value("...").span(1)`；`horizontal()`（默认）/`vertical()`、`columns(n)` 跨列、分隔符、尺寸与自定义标签宽度；适合元数据与摘要。
- `group_box::{GroupBox, GroupBoxVariant, GroupBoxVariants as _}`：带标题与边框/背景的分组容器。`GroupBox::new().fill().title("Settings").child(...)`，`normal`（默认无背景无边框）、`fill`、`outline`；`.footer("...")` 把说明放在表面下方（与标题左对齐、距表面 8px、小号弱化文本，不在内容区）；`.content_style(...)` 只改主体；`.id(...)` 可用于自定义 ID。
- `sidebar::{Sidebar, SidebarHeader, SidebarFooter, SidebarGroup, SidebarMenu, SidebarMenuItem, SidebarToggleButton}`（`Side` 从 `gpui_kit::component` 导入）：`Sidebar::new().header(SidebarHeader::new().child("App")).child(SidebarGroup::new("Navigation").child(SidebarMenu::new().child(SidebarMenuItem::new("Dashboard").icon(...).on_click(...)))).footer(...)`；支持折叠 `.collapsed(bool).collapsible(true)`、嵌套菜单、键盘导航、多组、组标题操作、徽章与后缀、右侧放置、上下文菜单、自定义宽度与样式、可交互页头、页脚用户信息、响应式；折叠时图标仍可辨识，切换按钮 `SidebarToggleButton::new().collapsed(...)`。
- `toolbar::Toolbar`：透明的命令容器，默认无背景无边框，实现 `Styled` 与 `Sizable`。`Toolbar::new("toolbar").child(Button::new(...)).content(Separator::vertical().h_5()).child(...)`；`child/children` 接收 `Sizable` 控件并由 Toolbar 统一最终尺寸（即使控件在链中先设 `.small()`），`content/contents` 用于文本、分隔符、弹性占位和自定义布局；项按源顺序渲染。尺寸 `xsmall` 28px、`small` 32px 默认、`medium` 48px，是**最小高度**，内容更高时容器增长；`.disabled(value)` 禁用方向键漫游，不代劳禁用子控件（由调用方禁用）。命令按钮自动得到 `ghost + compact`；纯图标按钮必须加 `.tooltip(...)` 作为名称；`content(div().flex_1())` 可把后续项推到尾部。水平箭头左右移动，垂直上下，Home/End 首尾，Tab 进入/离开，工具栏自身不是 Tab 停靠点。
- `title_bar::TitleBar`（平台相关）：替换系统标题栏。`TitleBar::new().child(...)`，可选 `on_close_window(fn)`（Linux）、`TitleBar::title_bar_options()` / `window_options()`；平台差异：macOS 使用原生红绿灯（位置约 `(9px, 9px)`，左内边距 80px，双击调用 `window.titlebar_double_click()`，默认透明）；Windows 自绘最小化/最大化/关闭按钮（每个 34px 宽，左内边距 12px，使用系统窗口控制区域）；Linux 自绘控制按钮（支持自定义关闭回调、双击最大化/还原、右键窗口菜单、标题栏拖动）。标准高度 34px；窗口选项可设 `appears_transparent`（默认 true）、`traffic_light_position`、`title`、`app_owns_titlebar_drag`（仅 macOS）。只负责标题栏区域，窗口拖动由组件处理。
- `status_bar::StatusBar`：底部状态栏，`StatusBar::new().left("Ready").child("README.md").right("UTF-8")`；`left/right` 可多次追加，`child/children` 放中间。只读信息直接传字符串/非交互元素（无悬停），可点击项用 `Button::new(id).ghost().xsmall()`，分隔用 `Separator::vertical()`。中间区域在两个侧边都存在时居中，只有左侧时尾对齐，否则起对齐。颜色来自 `status_bar`/`status_bar_border` 令牌，缺省回退 `background`/`border`。

## 滚动与可调整布局

- `scrollable` 组件实际提供 trait `scroll::{ScrollableElement, ScrollbarAxis, ScrollbarMode}` 与 `StyledExt`：在元素上调用 `overflow_scrollbar()`（按需两轴原生滚动条）、`overflow_x_scrollbar()`、`overflow_y_scrollbar()`，把普通 `div`/`v_flex`/`h_flex` 变成带主题滚动条的滚动容器；需稳定 `.id(...)`、受约束的尺寸与最小尺寸释放规则（见核心布局）。也支持自定义滚动条、程序化滚动、虚拟化（内部用 `VirtualList`）、滚到指定项、变高项与主题定制。手动滚动条用 `scroll::{Scrollbar, ScrollbarState, ...}`。滚动条必须属于真正滚动的区域，区域边界即滚动条位置；避免嵌套滚动，滚轮只路由到预期轴。
- `resizable::{h_resizable, v_resizable, resizable_panel, resize_handle, ResizablePanelGroup, ResizablePanel, ResizableState, ResizablePanelEvent, HandleEdge}`：可调整分栏。`h_resizable("my-layout").on_resize(|state, window, cx| { let sizes = state.read(cx).sizes(); }).child(resizable_panel().child(...))`；支持多个面板、嵌套布局/嵌套组、尺寸约束、固定面板、条件显示与文件浏览器/IDE/仪表盘布局。`ResizableState` 保存面板尺寸并随容器保持比例，固定面板保持大小；面板有最小尺寸约束。`resize_handle` 与 `HandleEdge` 支持独立手柄与边缘定位。面板 ID 在布局作用域内唯一；面板视图渲染要使用稳定结构，拖动手柄不阻塞滚动。
- “可调整布局”的拖动手感与主题使用组件封装：`resizable` 组件提供可见手柄与主题外观；Base `Resizable` 提供无样式行为。

## 设置页

`setting::{Settings, SettingsState, SettingPage, SettingGroup, SettingItem, SettingField, NumberFieldOptions}`（`SettingSection` 也可用于给侧边栏分节）。结构为 `Settings → SettingPage → SettingGroup → SettingItem → SettingField`：

```rust
Settings::new("my-settings")
    .pages(vec![
        SettingPage::new("General")
            .default_open(true)
            .group(SettingGroup::new().title("Basic Options").item(
                SettingItem::new("Enable Feature", SettingField::switch(
                    |cx: &App| true,
                    |val: bool, cx: &mut App| { /* 保存设置 */ },
                ))
            ))
    ])
```

- 支持按标题、描述与 `keywords` 搜索过滤；搜索时只显示含匹配页的分节标题；选中内容在搜索时保持可用。`SettingPage` 可 `default_open(true)`（默认展开）、带图标/标题后缀、`resettable`（可重置）；页面可用 `page` 无标题列出，或用 `SettingSection` 分组。
- `SettingGroup` 基于 `GroupBox` 风格，可无标题、可把 footer 放在表面外；`SettingItem` 默认水平布局，`.layout(Axis::Vertical)` 改为纵向，支持禁用、Markdown 描述、`keywords`（仅用于搜索匹配，不渲染）与自定义 render 闭包；`SettingField` 支持 Switch、Checkbox、Input、Dropdown、NumberInput 与自定义 render/元素，`NumberFieldOptions` 控制数值字段。
- 应用控制：`SettingsState` 可从应用持有并驱动选中页/搜索/定位项；`reveal_item(id)` 滚动到某设置项并高亮（高亮最多 10 秒，仅在项已渲染且请求后下一帧执行）；ID 跨页唯一且不随功能开关变化。搜索与过滤只影响显示，不改变设置值。

## 容器使用约定

- 容器组件默认依赖主题语义色与圆角；应用可加 `Styled` 微调，但不要把产品字面色逐层写进容器。
- 页面级结构用 `Sidebar`/`Toolbar`/`TitleBar`/`StatusBar` 组合；不要自己重造窗口拖动、窗口按钮、状态栏悬停效果或设置页搜索。
- 分组与层次用 `GroupBox`、`SettingGroup`、`DescriptionList` 表达语义，不要用无意义嵌套 `div` 模拟。
- 侧边栏、工具栏与状态栏中的图标按钮都要有可访问名称（tooltip 或无障碍标签）；菜单/次级操作优先用组件提供的菜单/下拉，不要用悬停图标条。
