---
name: gpui-kit-component-forms
description: GPUI Component 表单组件：Input、Textarea、Editor、Select、Combobox、NumberInput、日期时间、OTP、快捷键、语音、颜色、Form、InputGroup 与 Calendar。
---

# 表单组件

表单组件遵循同一所有权模式：输入/选择/日期/颜色等有状态控件把 `Entity<...State>` 存在视图里并只创建一次，组件元素（`Input::new(&state)` 等）是值型呈现；状态变化由组件事件或回调报告，应用更新模型并 `cx.notify()`。只有可访问标签/描述来自模型时，不要用邻近文本代替显式命名。

## 文本输入

- `input::{Input, InputState}`：`let input = cx.new(|cx| InputState::new(window, cx)); Input::new(&input)`。支持 placeholder、默认值、可清除、前缀/后缀、密码掩码、尺寸、禁用、只读（外观正常，可聚焦/选择/复制，但拒绝用户修改）、ESC 清除、验证、输入掩码、自定义外观、右键菜单、触摸选择、粘贴钩子 `on_paste`（在默认插入前拦截剪贴板，使粘贴图片/文件可写入应用状态）与光标闪烁。`InputEvent::Change` 等通过 `cx.subscribe(&input, ...)`/`subscribe_in` 获取；`set_value` 是程序化设置，不产生用户编辑事件。
  - 原子行内 token：用于提及、文件引用、命令等应作为整体选择/删除/复制的片段；token 渲染为 `InputToken`，`token` 槽可自定义；异步打开引用/预览不能编辑输入；token ID 不能为空，文本与标签必须是非空单行且无控制字符，范围不能重叠或切开 Unicode 字素，文本必须与范围匹配；验证错误暴露 `error.code`（如 `InvalidBoundary`）。不支持用于 NumberInput、格式化掩码或密码字段。
  - 对话框中的输入等保留状态要在窗口闭包内创建并长期持有；不要每次 `render` 新建 `InputState`。
- `input::{Textarea, TextareaState}`：`TextareaState::new(window, cx).rows(5).placeholder("Notes")`，`Textarea::new(&notes)`。支持固定行数、自动增长、按内容定尺寸、滚动、滚动回弹、值/事件、尺寸、外观与原子行内 token。只读仍可滚动/选择/复制。
- `input::{Editor, EditorState, TabSize}`：源码编辑器。`EditorState::new(window, cx).language("rust").line_number(true).folding(true).tab_size(TabSize { tab_size: 4, hard_tabs: false }).default_value("...")`；`Editor::new(&editor)`。支持语法高亮、行号/折叠/装饰、多光标与列选择、行命令、搜索替换（默认启用，只读编辑器隐藏替换 UI）、LSP 风格的补全/悬停/签名帮助/重命名/文档高亮/代码动作/嵌入提示/诊断等 provider 接缝；补全与悬停等动作没有默认快捷键，需自行绑定到编辑器 Action。语言自动缩进/括号补全等由语言配置提供；浏览器目标无代码折叠，8 种 tree-sitter 语法不可用。

## 选择与组合框

- `select::{Select, SelectState, SelectItem, SelectDelegate, SelectEvent, SearchableVec, SelectGroup}`：`SelectState::new(vec!["Apple", "Orange"], Some(IndexPath::default()), window, cx)` 放进 Entity，`Select::new(&state)`。选项须实现 `SelectItem`，内置 `String`、`SharedString`、`&'static str`；`SelectState::new` 第二参为初始选中 `Option<IndexPath>`，`None` 无初始选择。支持 placeholder、可搜索（`.searchable(true)`）、匹配高亮 `.highlight_matches(true)`（默认关，自定义行需同时实现 `render_highlighted`）、自定义 `SelectItem`、分组 `SelectGroup`、尺寸、禁用项、可清除、自定义外观、变高项、空状态、事件与程序化变更。`Select` 在 `<= 0.3.x` 名为 `Dropdown`；`on_click` 等受控回调需同步状态。可访问名用 `.accessibility_label(...)`（名称不随选择变化），已提交值自动作为无障碍值并在未选时回退 placeholder。键盘：Tab 聚焦、Enter/Space 打开或选择、上下导航（关闭时打开）、Escape 关闭、字母跳到下一标签。
- `combobox::{Combobox, ComboboxState, ComboboxEvent, ComboboxTriggerCtx}` + `searchable_list::{SearchableListItem, SearchableVec, SearchableGroup}`：`ComboboxState::new(SearchableVec::new(vec!["Next.js", ...]), vec![], window, cx).searchable(true)`，`Combobox::new(&state).placeholder(...)`。与 Select 相比支持多选 `.multiple(true)`、自定义触发器、自定义项与 footer action；支持分组、预选、禁用项（选项 `disabled()` 返回 true）、自定义勾选图标、变高项、尺寸、可清除、禁用、事件与程序化变更。`set_selected_values` 会先清空搜索查询；值通过当前 delegate 解析，不存在的值被忽略；查询不决定选择结果。高亮匹配默认关；自定义行需同时覆盖 `render_highlighted(q, ...)` 与 `render`。键盘：Tab 聚焦触发器、Enter 打开或确认高亮项、上下导航、Escape 关闭。

## 数字、日期、时间与 OTP

- `input::{InputState, NumberInput, NumberInputEvent, StepAction}`：数字输入复用 `InputState`（`default_value("1")`），`NumberInput::new(&number_input)`。支持输入限制与归一化、min/max/step、动态 step、数字格式化（`MaskPattern::Number`）、尺寸、步进按钮（`StepAction`）、前后缀、禁用、无默认样式与 `NumberInputEvent` 处理；无可见标签时必须 `.accessibility_label(...)`。
- `date_picker::{DatePicker, DatePickerState, DateRangePreset, DatePickerEvent, DateTime}` + `calendar::{Date, Matcher}` + `time_field::{HourCycle, TimePrecision}`：`DatePickerState::new(window, cx)`，`DatePicker::new(&state)`。支持单日/日期范围、日期 + 时间（仅单个日期选择器在设置 `time_precision` 时附加时间；范围选择器始终只编辑日期）、自定义日期格式（默认 `%Y/%m/%d`；格式器只对已选日期或两端完整的范围调用，默认格式下时间字段需自行写入格式串）、placeholder、尺寸、禁用、可清除、日期限制（周末/区间/禁用集合）、预设范围（`DateRangePreset`）、多月份展示、事件、时区 `time_zone`（决定“今天”的日期来源）与自定义年份范围（默认当前年前后 50 年，`set_year_range`）。时间默认 24 小时制；`TimePrecision::Minute` 默认 `%H:%M`、12 小时制 `%I:%M %p`；`Second` 为 `%H:%M:%S` / `%I:%M:%S %p`。
- `time_field::{HourCycle, TimeField, TimeFieldEvent, TimeFieldState, TimePrecision}`：独立的时分秒（可选 AM/PM）分段输入；API 与行为同 Base Time Field 的状态/事件模型；支持尺寸、禁用、无效态与 12/24 小时制。
- `input::{OtpEvent, OtpInput, OtpState}`：`OtpState::new(6, window, cx)`，`OtpInput::new(&otp_state)`；支持默认值、掩码、尺寸、分组布局、禁用、码长、`OtpEvent`、程序化控制；整组需可访问标签。
- `shortcut_input::{ShortcutInput, ShortcutInputEvent, ShortcutInputState}`：记录键盘快捷键（如设置页的“New Tab”）。`ShortcutInputState::new(window, cx).default_value(Keystroke::parse("ctrl-shift-t").unwrap())`；`ShortcutInput::new(&state).accessibility_label("New Tab").placeholder("Record shortcut")`。聚焦时下一个带修饰键的按键成为值，期间应用键位不触发；值类型为 GPUI `Keystroke`，`unparse(os)` 转文本，`Keystroke::parse_with_os` 解析，`KeyBinding::load` 用于绑定；`ShortcutInputEvent::Change(Option<Keystroke>)` 报告变化；`set_value` 不发事件；支持尺寸、禁用与录制态。

## 语音、颜色、表单布局与分组

- `speech::{SpeechButton, SpeechEvent, SpeechState, SpeechStatus, SpeechWaveform}`（实验、平台相关）：需 `gpui-kit` 的 `speech` 特性（引入 `cpal`，Linux 还需 ALSA 开发包）。`SpeechState::new` 拥有听写会话：从 `AudioInput` 采集音频、交给 `SpeechRecognizer`、保存转写并发送 `SpeechEvent`（如 `Final(text)`、`Error(...)`）；`SpeechButton` 开始/停止，`SpeechWaveform` 显示输入电平。状态不会自行改输入框，订阅 `SpeechEvent` 后把最终文本插入目标输入；默认使用 macOS/Windows 系统识别器与默认麦克风，可替换 `SpeechRecognizer` 与 `AudioInput`；无特性或 Web 上类型仍存在但无默认输入/系统识别器，需同时提供应用级识别器与输入。
- `color_picker::{ColorPicker, ColorPickerEvent, ColorPickerState, ColorSelect}`：`ColorPickerState::new(window, cx).default_value(cx.theme().primary)`，`ColorPicker::new(&state)`；支持事件、默认值、尺寸、自定义精选色/自定义色块、图标代替色块、标签、自定义锚点、`ColorSelect` 独立色板组件；颜色格式 RGB/HSL/Hex 与 alpha 通道；提供完整取色界面（调色板、精选色、Hex 输入）。选择不能只靠颜色区分，确保文本值与键盘操作。
- `form::{field, v_form, h_form, Form, Field}`：`v_form().child(field().label("Name").child(Input::new(&name_input)))`；`Field` 支持 `.required(true)`、描述、动态描述、验证错误（错误替代描述显示）、可见性、布局/尺寸；`Form` 支持纵向（默认）、横向、多列、提交处理、字段分组、自定义字段、条件字段与网格跨列/定位/响应式。
- `input::{InputGroup, InputGroupAddon, InputGroupAddonAlignment, InputGroupButton, InputGroupInput, InputGroupText}`：`InputGroup::new("search").max_w(rems(24.)).input(InputGroupInput::new(&query).aria_label("Search")).addon(InputGroupAddon::new("search-icon").child(Icon::new(IconName::Search).size_4())).addon(...)`；用于把文本、图标、按钮或工具条放进同一个外框；简单前后缀直接用 `Input` 的 prefix/suffix。`InputGroupInput` 拥有自己的列表/清除/粘贴等行为（与 `Input` 略有差异）；`InputEvent::Change` 报告用户编辑，`set_value` 不报告；`InputGroupAddon` 可 `InlineEnd` 对齐，`InputGroupButton` 可点击并支持 `disabled`；`InputGroupText` 显示计数等文本。
- `calendar::{Calendar, CalendarState, CalendarEvent, Date, Matcher}`：`CalendarState::new(window, cx)`，`Calendar::new(&state)`；单日期/日期范围/多月展示、日期限制（周末、特定星期、范围、间隔、自定义匹配器）、月份/年份导航（月名切月选择器、年名切 20 年分页的年选择器）、事件 `CalendarEvent`、`time_zone`、自定义样式与尺寸；日期需可访问标签与选中/禁用/今天状态，支持方向键；RTL 下左右键与周边界一致反转。
