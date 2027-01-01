---
name: gpui-kit-base-primitives
description: gpui-base 40 个无样式交互原语的导入路径、受控状态、关键 API、键盘与无障碍约束。
---

# GPUI Base 原语目录

所有原语从 `gpui_kit::base`（或其中的 `input` 子模块）导入。它们只提供行为、语义与必要几何，不提供产品配色、间距或圆角；状态由父级 View/Entity 持有，回调用 `cx.notify()` 触发重绘，组件 ID 跨渲染稳定。通用的无障碍约束是所有控件都要有可访问名称、键盘路径与可见状态；以下只列各原语的特殊要求。

## 按钮、选择与开关

| 原语与导入 | 行为與要点 |
| --- | --- |
| `Button` | 无样式可按压控件，带语义状态与键盘激活；悬停、按下、焦点、禁用外观由应用样式化；使用稳定 ID |
| `Link` | 可访问的链接式控件，样式自定；仅用于外部目标/资源，`open_with` 接缝可自定义路由 |
| `Checkbox`, `CheckboxIndicator` | 受控三态勾选，指示器单独样式化；暴露 checked/unchecked/indeterminate/disabled；标签与控件关联 |
| `Radio` | 受控单选条目，暴露选中与禁用语义；每个选项有标签并放在具名组内 |
| `Radio` + `RadioGroup` | `RadioGroup` 分组并负责方向键在可用选项间的单选导航；组有名，只有一个 checked |
| `Switch`, `SwitchTrack`, `SwitchThumb` | 受控开/关，轨道与滑块分别样式化；暴露 checked 且名称稳定 |
| `Toggle` | 受控两态可按压控件（如格式开关）；暴露 pressed 与稳定名称 |
| `Toggle`, `ToggleGroup` | `ToggleGroup` 协调一组 toggle 的单选或多选；组有名，各选择态与焦点顺序可预测 |
| `Slider`, `SliderState` | 状态驱动范围输入，轨道/指示器/滑块可独立样式化；暴露数值、范围、步长、方向与可访问 Increment/Decrement/SetValue；`.accessibility_label(...)` 命名；要键盘操作需 `.track_focus(...)`：方向键一步，PageUp/PageDown 十步，Home/End 到两端，每步先发 `Change` 再发 `Release`；`SetValue` 移动被报告端（范围滑块为末端）并服从步长与范围 |

## 输入、选择与日期

| 原语与导入 | 行为与要点 |
| --- | --- |
| `input::{Input, InputEvent, InputState}` | 单行输入，拥有编辑、选区、焦点、键盘、IME、掩码、验证与事件。`InputState::new(window, cx).placeholder(...).default_value(...).masked(true).validate(...)`；支持 `mask_pattern`、`pattern`、`min`、`max`、`step`、`step_by`；`unmask_value()` 取掩码底层值；事件 `InputEvent::Change`、`PressEnter`、`Focus`、`Blur`；值通过 `state.set_value(text, window, cx)` / `state.value()` 读写；`InputEditorStyle` 提供外观 |
| `input::{Textarea, TextareaState, InputEvent}` | 多行输入，固定行数或自动增长；同一套 `InputEvent`；无样式，需 `InputEditorStyle` |
| `NumberInput`（`Decrement`, `Increment`, `NumberInput`, `NumberInputText`） | 数字输入，带可复用的步进/减步行为；spinbutton 本身无可见文本，必须 `.accessibility_label(...)`；暴露标签、值、范围与键盘步进动作 |
| `OtpInput`, `OtpState` | 由共享文本状态驱动的多格一次性验证码；整组需标签，播报长度与错误，支持粘贴 |
| `HourCycle`, `TimeField`, `TimeFieldEvent`, `TimeFieldState`, `TimePrecision` | 分段时刻编辑；`TimeFieldState` 持有时间、精度（`Minute`/`Second`）与小时制（默认 `H23`，可 `H12`）；`set_time` 不发事件，用户编辑发 `Change`；整字段一个 Tab 停靠点，上下步进当前段不跨段，左右/Tab 切段，数字输入两字符缓冲，`a`/`p` 设上午下午，Backspace/Delete 重置段；根暴露 `Role::TimeInput` 与格式化时间值；段宽固定或表格数字避免宽度跳动 |
| `GridArea`, `GridItem`, `GridLayout`, `GridLayoutEvent`, `GridLayoutState`, `grid_drag_handle` | 见下方“Grid Layout” |
| `Calendar`, `CalendarState` | 状态驱动日期网格，支持选择匹配器与自定义项渲染；日期有标签、选中/禁用/今天状态，方向键导航；RTL 下周边界与左右键一起反转 |
| `ColorPicker`, `ColorPickerEvent`, `ColorPickerState`, `ColorSwatch` | 自定义取色 UI 的状态与交互基础；根暴露触发器展开态，色块以十六进制值为可访问名并报告选中；选择不能只靠颜色表达，需文本颜色值与键盘控制 |
| `Combobox` | 文本输入配键盘可导航建议与选择；输入状态拥有查询文本，delegate 提供选项、过滤与选择；同步输入、弹层、活动选项与已选值，所有选项可达 |
| `Select` | 按钮式选择控件，后接锚定弹层；受控根设 `.accessibility_label(...)` 与 `.accessibility_value(...)`（已提交选择，不是临时搜索光标），暴露展开状态与激活路径，禁用时不暴露激活 |
| `DatePicker` | 焦点感知的日期输入，组合日历行为与弹层；标签、符合 locale 的日期播报与可用键盘操作的日历 |

**Input/Textarea 光标闪烁**：默认聚焦输入每 500ms 闪烁，输入或移动光标时保持显示。`Theme::global_mut(cx).cursor_blink = CursorBlink::...` 可设 `blinking(Duration)`、`with_idle_timeout`、`steady()`、`default()`；规则详见基础系统文档。

## 浮层与提示

| 原语与导入 | 行为与要点 |
| --- | --- |
| `Dialog`, `DialogBackdrop`, `DialogClose`, `DialogDescription`, `DialogPopup`, `DialogTitle`, `DialogTrigger` | 可组合模态面，提供焦点管理、背景、标题与关闭部件；`DialogHandle::open/close` 状态变化时同步调用 `on_open_change`，若回调要更新调用方正在更新的 Entity，用 `window.defer` 避免重入/panic；需标题、初始与返回焦点、焦点陷阱、Escape 策略与显式关闭动作 |
| `AlertDialog`, `AlertDialogAction`, `AlertDialogCancel`, `AlertDialogDescription`, `AlertDialogPopup`, `AlertDialogTitle`, `AlertDialogTrigger` | 要求明确决定的模态确认面；提供标题与说明、捕获焦点、提供取消并把焦点还给打开者 |
| `HoverCard` | 与指针或键盘触发器关联的延迟浮层卡片；必须也能从键盘焦点触发，重要信息不能只存在于悬停内容中 |
| `Popover` | 锚定浮层，开放状态可受控或内部管理；支持 Escape/外部关闭并归还焦点，只有内容需要时才移动焦点 |
| `Popup` | 低层“触发器 + 锚定浮层内容”宿主；调用方必须自行提供正确的菜单/listbox/dialog 语义与焦点策略 |
| `Sheet` | 从边缘进入的模态面，管理关闭与焦点；应用对话框语义：标题、焦点捕获与恢复、关闭方式 |
| `Toast`, `ToastManager`, `ToastOptions`, `ToastStack` | 受管、带动画的临时消息栈；通过 toast 状态推入消息，状态转换在入场/退场期间保留条目；合理选择 live-region 优先级，不把必要操作只放在会过期的内容中 |
| `Tooltip` | 与触发元素关联的延迟定位描述；悬停与焦点都要显示；工具提示只补充名称，不包含必需控件 |

## 布局、展开、导航与集合

| 原语与导入 | 行为与要点 |
| --- | --- |
| `Accordion`, `AccordionHeader`, `AccordionItem`, `AccordionPanel`, `AccordionTrigger` | 由可独立样式化的头部、触发器、面板组成的折叠组；命名每个触发器，暴露展开状态，折叠面板内容从焦点顺序移除 |
| `Collapsible` | 可组合的显示/隐藏区域，不规定触发器外观；触发器有名称与展开态，隐藏内容从焦点顺序移除 |
| `ResizablePanel`, `ResizablePanelGroup`, `ResizableState`, `h_resizable`, `resizable_panel`, `resize_handle` | 面板组与调整手柄；拖动受最小尺寸约束，容器缩放时保持比例，`fixed()` 面板保持自身尺寸；Base 拥有手柄 9px 命中带、光标与拖拽，`ResizeHandleRenderer` 按 `ResizeHandleState`（`Idle`/`Hovered`/`Pressed`/`Dragging`）提供外观，返回 `None` 保留默认一像素线；独立 `resize_handle(id, axis)` 走自身 `on_drag`，`.inside(HandleEdge)` 把命中带限制在容器内；提供键盘替代并保持可用最小面板尺寸 |
| `Scrollbar`, `ScrollbarAxis`, `ScrollbarEntrance`, `ScrollbarMode`, `ScrollbarMotion`, `ScrollbarPlacement`, `ScrollbarStyles`, `ScrollbarTheme` | 连接 `ScrollHandle` 的自绘滚动条；`Scrollbar::new(&handle)` 双轴，`vertical`/`horizontal` 单轴；模式 `Scrolling`（滚动/拖动或悬停已显示条时显示，静止后延迟隐藏）、`Hover`（指针进入轨道才显示）、`Always`；默认 6px 静止滑块，悬停轨道不加宽；Hover 滑块悬停时从最近边缘滑入并淡入；`Always` 跳过可见性动画；默认运动 2 秒，减少动态效果下不依赖运动；滚动条不改变布局或命中框；手柄需高对比并保留滚轮/触控板/键盘滚动，分别测试单轴与双轴 |
| `Tab`, `Tabs` | 标签列表与可访问标签控件，受控选中；标签关联对应面板并支持键盘遍历 |
| `Tree`, `TreeItem`, `TreeState` | 虚拟化层级列表，显式展开与选择状态；`TreeState` 拥有项、展开与选择；`TreeState::multiple(true)` 支持多选，`selection_events()` 返回的 Entity 在选择变化时发 `SelectionChange`；暴露层级、级别、展开与选中，保留键盘移动与可见焦点 |
| `Table`, `TableBody`, `TableCell`, `TableHead`, `TableHeader`, `TableRow` | 语义表格原语，组合表头、表体、行与单元格；保留阅读顺序并分别暴露排序/选择控件 |
| `GridArea`, `GridItem`, `GridLayout`, `GridLayoutEvent`, `GridLayoutState`, `grid_drag_handle` | 见下节 |
| `NavMotion`, `NavOperation`, `NavPage`, `NavStack`, `NavStackState` | 见下节 |
| `Progress`, `ProgressIndicator`, `ProgressTrack` | 可组合进度轨道与指示器；暴露任务标签与数值；进度未知时才用不确定态 |
| `Avatar`, `AvatarFallback`, `AvatarImage` | 带头像图片与可组合回退内容的头像；回退文本应标识实体，装饰头像不重复附近标签 |
| `Pagination`, `PaginationState` | 受控分页导航，当前页与总页数显式传入；标识当前页、命名上一页/下一页，并禁用不可用边界操作 |

### Grid Layout

- `GridLayoutState` 拥有布局及规则：`cols(n)`、`compaction(Option<Axis>)`、`prevent_collision(bool)`、`draggable(bool)`、`resizable(bool)`、`default_areas(...)`。先设规则再设 `default_areas`，因为区域按当前规则落位。
- `GridArea` 是零基单元格放置记录：`col`、`row`（从 0 起，不是 CSS 的 1 基网格线）、`col_span`、`row_span`、`min_span`/`max_span`、`locked`；可 `Serialize`/`Deserialize`，除 id 与位置外字段有默认值。`GridItem` 实现 `Styled` + `ParentElement`；`GridLayout::new(id, &state).row_height(rems(...)).gap_3().item(GridItem::new("id").child(...))`。`grid_drag_handle(&state, id)` 给 `drag_handle_only(true)` 的项提供拖动元素。
- 默认不绘制任何东西：`dragging_item`、`selected_item`、`focused_item` 样式钩子，`placeholder`、`resize_handle`、`transition(Transition)` 外观钩子。项产生碰撞时互相推开、向顶部浮动并绕开锁定项。
- 事件：订阅 `GridLayoutEvent::Change` 持久化，提交的变更（拖拽/调整大小释放、键盘命令后、`move_item`/`resize_item` 后）各发一次，指针移动中不发；`set_areas` 替换布局且不发事件；`GridLayoutEvent::Select` 在用户点击或 Tab/Shift-Tab 改选时发一次；`set_selected_item` 不发；事件 `#[non_exhaustive]`，匹配需通配分支。
- 窄窗口：`.reflow(cols)` 仅在显示上按更少列重排（压缩到上方、保留锁定项），不改变状态中布局；重排期间只读（不能拖拽/调整/键盘移动），选择仍可用，不会把窄宽度布局存回。用 `window.viewport_size().width` 条件切换。
- 键盘（`GridLayout` 上下文中的 `MoveLeft/Right/Up/Down`、`ShrinkWidth/GrowWidth/ShrinkHeight/GrowHeight`、`SelectNextItem/SelectPreviousItem`）：点击选中并聚焦；方向键移动选中项一格，Shift+方向键调整大小，Tab/Shift-Tab 改选，Escape 取消拖拽；越过首尾时 Tab 交还焦点离开网格。
- 无障碍：网格是标签组，默认名 `Grid layout`，用 `GridLayout::accessibility_label` 命名内容；每项是报告选中状态的组，用 `GridItem::accessibility_label`（通常是可见标题）命名。
- 项 ID 必须稳定且重排不变；网格宽随容器、高随行数，可能超出窗口时放入可滚动区域。

### Nav Stack

- `NavStackState` 是持有视图栈的 Entity，渲染它的视图应观察它；页面需要导航时持有栈的 `WeakEntity`。方法：
  - `push(view, motion, cx)`：压在当前顶部之上；进入空栈时立即显示（类似 `initialItem`）。
  - `pop(motion, cx)`：弹出顶部并返回；根永不弹出，深度为 1 时返回 `None`。
  - `pop_to_root(motion, cx)`：一次过渡弹掉根以上全部并返回它们。
  - `forward(motion, cx)`：把最近弹出的视图送回当前顶部并返回；自上次 push 后没弹过则 `None`。
  - `replace(view, motion, cx)`：替换顶部并返回被替换者，保留前进视图；空栈时等于 push。
  - `clear(cx)`：立即清空栈与前进视图。
  - `depth()`、`is_empty()`、`current()`、`views()`、`forward_views()`：读取状态；`depth() > 1` 显示返回按钮，`forward_views()` 非空显示前进按钮。
- 动画分两层且默认都不动画：栈的 `transition(Transition)`（不设则直接切换）与每次调用的 `NavMotion::Animated`/`NavMotion::Immediate`（恢复栈或从命令跳页用 Immediate）；`item` 渲染器决定如何动画。`NavStack::new(&self.stack).transition(Transition::new(Duration::from_millis(220))).item(|page, _, _| ...)`；页面提供 `phase()`（`PresencePhase::Entering`/`Exiting`）与 `operation()`（`NavOperation::Push`/`Pop`/...）及 `progress()`。
- push/pop/replace 后离场视图保持挂载直到 `Transition` 结束；push/替换页面绘制在被覆盖页之上，pop 页面绘制在揭示页之上；过渡结束后只有当前页可交互。
- 栈不移动焦点；`AnyView` 不带焦点句柄，页面需要时自行在入栈时获取焦点。页面是 Entity，栈保留栈上与最近弹出（可供 forward）的页面，其订阅和计时器在 push 丢弃或 `clear` 前有效。
- 无障碍：在页面自身顶部放标题作为地标，页面切换时播报；评估减少动态效果。

## 使用与样式化要点

- Base 原语导出具体部件（header/trigger/panel、track/indicator/thumb 等）而非隐藏内部结构；用 `Styled` 和 GPUI 交互样式为这些部件建立设计系统，不要覆盖内部任意后代。
- 每个受控原语都接受当前值并在回调中报告下一值；调用方更新模型并 `cx.notify()`，不要保留第二份隐藏状态。
- 需要现成主题、尺寸阶梯、图标与数据系统的项目优先使用 GPUI Component 对应组件；Base 用于自建设计系统或需要完全控制呈现的场合。
