---
name: gpui-kit-component-basic
description: GPUI Component 基础组件：按钮、开关选择、标签状态、消息对话、附件、附图、空状态、文本展示等。
---

# 基础组件

组件导入路径均为 `gpui_kit::component::<模块>`，常用 trait 从 `gpui_kit::component` 导入（`ActiveTheme`、`Sizable`、`Disableable`、`Selectable`、`Colorize`、`WindowExt` 等）。带 `::new(...)` 的组件通常使用 `RenderOnce`，状态从调用方当前值传入、回调用新值回报；组件外观与交互状态跟随主题。

## 按钮、状态与展示

| 组件 | 导入与关键用法 |
| --- | --- |
| `Button` | `button::{Button, ButtonGroup, ButtonVariants as _, DropdownButton}`；`Button::new("save").primary().label("Save").on_click(...)`；未指定变体时为 `secondary` 外观；变体 `primary`、`secondary`、`danger`、`warning`、`success`、`info`、`ghost`、`link`、`text`；`.outline()` 与变体组合；`.compact()` 减内边距；`Sizable` 提供 `xsmall/small/medium(默认)/large`；图标支持 `Icon`/`IconName`、`Spinner`、`ProgressCircle`；`.icon(...)`、`.tooltip(...)`、`.tooltip_placement(...)`、`.loading(true)`（加载中可用 Spinner/ProgressCircle 替换图标或加在标签前）、`ButtonGroup` 成组；按钮命令语义优先于 Link。`DropdownButton::new("id").button(Button::new(...)).dropdown_menu(|menu, _, _| ...)` 左侧按钮独立响应，右侧触发器打开菜单。 |
| `Tag` | `tag::Tag`；`Tag::primary().child("...")`，`secondary/danger/success/warning/info`、`.outline()`、`.small()`、`.color(ColorName::Blue)`、`.custom(hsla, foreground, border)`、`.rounded_full()`/`.rounded(...)`；用于分类与状态，不用状态色做装饰。 |
| `Badge` | `badge::Badge`；`Badge::new().count(3).child(Icon::new(IconName::Bell))`；支持变体、尺寸、颜色、图标/头像组合与嵌套；保持语义变体少而克制，普通元数据保持中性。 |
| `Kbd` | `kbd::Kbd`；`Kbd::new(Keystroke::parse("cmd-shift-p").unwrap())` 或 `.into()`；按平台格式化快捷键展示。 |
| `Icon` | `component::{Icon, IconName}`；`Icon::new(IconName::Heart)`，尺寸跟随组件尺寸阶梯，可换色与旋转；自定义 SVG 路径/字节用 `Icon::data` 或路径；完整目录见资产规则。 |
| `Spinner` | `spinner::Spinner`；`Spinner::new()`，支持自定义颜色、尺寸、图标；加载动画必须配静态文字/状态，不能只靠旋转告知。 |
| `Progress` | `progress::Progress` / `ProgressCircle`；`Progress::new("id").value(75.0)`，`.loading(true)` 表示不确定进度（忽略 value）；`Sizable` 高度约 `xsmall` 4px、`small` 6px、`medium` 8px 默认、`large` 10px；支持自定义颜色/样式与动态值；加载/不确定态配任务标签。 |
| `Skeleton` | `skeleton::Skeleton`；`Skeleton::new()`，支持文本行、圆形、矩形、`secondary` 变体、尺寸与动画；仅内容真正加载且形状已知时使用。 |
| `Shimmer` | `shimmer::{ShimmerStyle, ShimmerText}`；`ShimmerText::new("Thinking…")`；可配时长、高亮色、扩散、方向、只播放一次；遵守减少动态效果；不用于承载必要信息。 |
| `Rating` | `rating::Rating`；`Rating::new("my-rating").value(3).max(5).on_click(|value, _, _| ...)`；支持受控值、尺寸、自定义颜色、禁用、键盘与自定义最大值。 |
| `Stepper` | `stepper::{Stepper, StepperItem}`；`Stepper::new("id").selected_index(0).items([StepperItem::new().child("Step 1"), ...]).on_click(|step, _, _| ...)`；支持图标、纵向、文本居中、尺寸、禁用。 |
| `Pagination` | `pagination::Pagination`；`Pagination::new("id").current_page(5).total_pages(10).on_click(|page, _, cx| ...)`；可见页数、紧凑样式、尺寸、禁用；当前页与边界按钮禁用状态明确。 |

## 选择与开关

| 组件 | 导入与关键用法 |
| --- | --- |
| `Checkbox` | `checkbox::Checkbox`；`Checkbox::new("id").label("...").checked(self.value).on_change(cx.listener(...))`；用 `on_change` 报告新 checked，`on_click` 是兼容别名且两者覆盖同一处理器。`indeterminate(true)` 画横线并向读屏报告混合态（不依赖 `checked`），激活混合态请求 `true`；支持尺寸 `xsmall/small/medium/large`、禁用。 |
| `Switch` | `switch::Switch`；`Switch::new("id").label("...").checked(bool).on_change(...)`；无可见标签时必须 `.accessibility_label(...)`；支持尺寸、禁用、`.color(...)` 自定义选中背景。 |
| `Radio` / `RadioGroup` | `radio::{Radio, RadioGroup}`；`RadioGroup::new("delivery").children(["Immediately", "Daily summary"]).selected_index(Some(0)).on_change(cx.listener(...))`（索引用 `Option<usize>`，单选组推荐）；支持横向/纵向、样式化组、禁用。 |
| `Toggle` / `ToggleGroup` | `button::{Toggle, ToggleGroup}`；按钮式两态选择，支持图标、受控值、变体、尺寸、禁用；`ToggleGroup` 单/多选，与普通 `Switch` 的语义区分：`Toggle` 用于格式/工具持久选择，`Switch` 用于设置开关。 |
| `Slider` | `slider::{Slider, SliderState, SliderEvent, SliderValue, ValueMapping}`；`SliderState::new().min(0.0).max(100.0).default_value(50.0).step(1.0)` 放进 Entity；`Slider::new(&state)`；范围值用 `default_value(20.0..80.0)`；纵向 `.vertical().h(px(200.))`；事件 `SliderEvent::Change(SliderValue)`（`start()` 取起点）；`ValueMapping` 支持非线性公式 `v = min × (max/min)^p`。 |

## 标签、头像、反馈与内容

| 组件 | 导入与关键用法 |
| --- | --- |
| `Label` | `label::{Label, HighlightsMatch}`；`Label::new("text")`，支持可选文本、次要文本、对齐、匹配高亮、颜色样式、掩码标签、多行与尺寸；表单标签用 `Field::label` 或 `Label`，不要用裸文本冒充可访问标签。 |
| `Alert` | `alert::Alert`；`Alert::new("alert-id", "message")`；info/success/warning/danger 等变体、尺寸、可关闭、banner 模式、自定义图标、Markdown 内容与条件显隐；变体保持语义且有节制。 |
| `Avatar` | `avatar::{Avatar, AvatarGroup}`；`Avatar::new().name("John Doe").src(url)`，无图时显示按名称生成的缩写与固定色相背景（12 个等距 OkLCH 色相，明暗主题均满足 WCAG AA）；`.placeholder(IconName::Building2)`；尺寸 `xsmall/small/medium(默认 48px)/large`、`with_size(px(...))`；`AvatarGroup::new().child(...)` 支持堆叠、上限与省略。 |
| `Attachment` | `attachment::{Attachment, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentGroup, AttachmentMedia, AttachmentStatus, AttachmentTitle}`；文件与媒体附件面，含生命周期状态（上传中/完成/失败等）、状态继承与覆盖、图片预览、尺寸/轴向、整卡点击、移除与重试、`AttachmentGroup`、主题令牌与无障碍状态指导；卡片边界内的交互不要越权。 |
| `Bubble` | `bubble::{Bubble, BubbleContent, BubbleGroup, BubbleReactionSide, BubbleReactions, BubbleVariant}`；`Bubble::new().alignment(MessageAlignment::Start).child("...")` 或 `.content(BubbleContent::new().child(...))`；默认 `Filled`、最大宽度 80% 父级、规则表面圆角 `theme.radius_2xl()`、`BubbleContent` 内边距 `px_3()/py_2()`；变体 `Secondary` 等；只在组件自身层负责对齐、最大宽度与反应区，不拥有消息记录、折叠态或反应模型；放入 `MessageContent::bubble(...)` 时由 `Message` 传播对齐，不要重复设置根对齐。 |
| `Message` | `message::{Message, MessageAlignment, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader}`；组合发送者身份、元数据、富内容与操作；可见分组、幽灵表面与内容内缩、主题令牌。 |
| `MessageScroller` | `message_scroller::{MessageScroller, MessageScrollerState}`；虚拟化消息列表，支持尾部跟随、流式追加、前插历史、未读与任意位置导航、动态行高与结构变更、跳到最新控件、滚动条/样式槽；从明确起始位置创建状态。 |
| `Marker` | `marker::{Marker, MarkerAlignment, MarkerContent, MarkerIcon, MarkerLoadingStyle, MarkerVariant}`；对话状态、通知、加载与分隔的紧凑组合行；变体有 plain、separator、border；支持对齐、加载样式、shimmer 配置、图标与交互子项。 |
| `Questionnaire` | `questionnaire::{Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoiceDescription, QuestionnaireChoices, QuestionnaireDescription, QuestionnaireError, ...}`；可组合多步问答，支持选择、自由文本（可挂 `InputState`）、验证、导航/跳过/提交、重置、条件项与键盘快捷键；定义项与状态分离。 |
| `TextView` | `text::{markdown, TextView}`；`markdown("# Hello ...").scrollable(true)`；Component 版本做主题适配，行为、插件、选择规则见基础系统 TextView；默认可选，`HTML` 不支持范围高亮。 |
| `Empty` | `empty::{Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, ...}`；`Empty::new().header(EmptyHeader::new().media(...).title(...).description(...))`；空状态说明下一步动作，可包含媒体、文本、操作与自定义内容。 |
| `Image` | 直接使用 GPUI 重导出的 `img()`/`svg()`；`with_assets(Assets)` 注册默认图标，自有图片需自定义 `AssetSource`；`img("images/cover.png").w(px(320.)).h(px(180.)).object_fit(ObjectFit::Cover)`；远程图片 `.id(...)` 后才能显示 200ms 后的 loading 状态与 fallback；缩略图切换是控件，用 `Button` 保留键盘与可访问名称。详见资源文档。 |
| `Clipboard` | `clipboard::Clipboard`；`Clipboard::new("id").value("Text").on_copied(...)`；支持带标签、outline、动态值、自定义内容与反馈通知。 |

## 折叠与焦点辅助

| 组件 | 导入与关键用法 |
| --- | --- |
| `Accordion` | `accordion::Accordion`；`Accordion::new("my-accordion").item(|item| item.title("Section").child("Content"))`；默认一次只开一项，`.multiple(true)` 允许多开；`.bordered(true)`、尺寸 `xsmall/small/medium/large`、`.disabled(true)`、`.on_toggle_click(|open_indices, window, cx| ...)`；自定义标题/图标。 |
| `Collapsible` | `collapsible::Collapsible`；基础展开/折叠，支持动画揭示；触发区可由应用自定义内容。 |
| `FocusTrap` | `component::FocusTrapElement`；`v_flex().child(...).focus_trap("trap1", &container_handle)`，Tab 在容器内循环而不逃逸；支持多个陷阱、与 Dialog/Sheet 组合、条件启用；容器句柄跨渲染保留，内部要有可达 Tab 停靠点；内置 Dialog/Sheet 已自带陷阱时不要重复叠加。 |
| `Tooltip` | 见“弹出与浮层”。 |
