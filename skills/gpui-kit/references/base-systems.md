---
name: gpui-kit-base-systems
description: gpui-base 无样式基础层：初始化与令牌、Motion、VirtualList、Dock、History、Plot、TextView、文本选择与编辑器基础。
---

# GPUI Base 基础系统

## 定位与初始化

`gpui-base` 是 GPUI Kit 的无样式基础：提供交互行为、受控状态、焦点管理、无障碍语义、动画、虚拟列表、Dock 与主题令牌，不规定布局与视觉。`gpui-component` 单向构建在它之上；自建设计系统可直接使用 Base。

- 使用 `gpui-kit` 统一入口时，`gpui_kit::open_window` 已创建 Base `Root` 并返回窗口与内容 Entity；`gpui_kit::base::init(cx)` 在窗口打开前调用一次；`gpui_kit::component::init(cx)` 已包含 Base 初始化。
- 仅用 Base 时，`gpui_base::Root` 负责窗口结构与浮层宿主；需要主题化浮层时仍须在开窗前显式初始化 Component。仅使用 `gpui-base` 依赖时需匹配仓库使用的 GPUI 版本。
- Base 控件默认无内边距、颜色与圆角，用普通 GPUI 样式方法呈现；`Button::new("save").px_3().py_2().rounded(...).bg(...)` 是常见形态。受控组件（Checkbox、Switch、Radio、Toggle）通过回调报告下一值，由视图保存并在下次渲染传回。
- `ColorTokens::light()` / `ColorTokens::dark()` 提供 Base 语义色（`background`/`foreground`、`surface`、`primary`、`secondary`、`muted`、`accent`、`destructive`、`border`、`input`、`ring`、`selection` 及对应前景）；`ColorTokens::default()` 是亮色。`component::init` 会把组件当前明暗主题投影到 Base tokens；仅用 Base 的应用在明暗切换时通过 `Theme::global_mut(cx).tokens.colors = ...` 安装匹配色板。
- Base 控件的 `ElementId` 必须跨渲染稳定。Theme 还控制光标闪烁：`Theme::global_mut(cx).cursor_blink = CursorBlink::blinking(Duration::from_millis(530)).with_idle_timeout(Duration::from_secs(5))`；默认 500ms 闪烁、无空闲超时；`steady()` 立即常显并取消闪烁任务；零间隔等同 `steady()`；超时从最近焦点/编辑/光标移动起算。修改策略会更新已有光标，变短可立即停闪，延长或移除超时可恢复空闲光标；空闲且带超时的光标停止触发重绘。

## Motion

见核心渲染文档的动画层级与减少动态效果规则。Base 额外约定：

- `transition(id, target, Transition, window, cx)` 适用于已知时长目标；每次独立动画值需稳定 ID；重定向从当前采样值开始，提前反向会缩短返回时长。`transition_with_status` 额外返回 `Idle`/`Delayed`/`Running`/`Finished`。
- `TransitionState` 让过渡超出元素生命周期（虚拟列表行滚出滚回）；把状态随数据保存，渲染时 `sample(target, policy, window, cx)`，状态为 `Delayed` 或 `Running` 时请求下一帧；克隆共享同一时钟，未渲染期间目标变化在下次采样开始过渡。
- `spring(id, target, Spring, window, cx)` 保留位置与速度，适合选中指示器等会中途改目标的空间值；`Spring::new(duration).with_damping(0.72)`；阻尼需有限非负，epsilon 需有限且大于零，可信常量可用 builder，配置/用户输入用 `try_with_damping`/`try_with_epsilon`（普通 builder 对非法值 panic）。直接操纵指针期间用 `.with_travel(false)`，释放后恢复。
- `Easing` 支持 CSS 关键字曲线、三次贝塞尔、全部 CSS step 位置与分段 `linear()` 停止点，非法参数返回类型化错误；`Discrete` 用于不可插值；`MotionTransform`、`MotionReveal` 组合在同一模型内。
- `transition` 用于时长目标，`TransitionState` 用于跨卸载，`spring` 用于变化目标，`Keyframes`/`Timing`/`animate_keyframes` 用于编写序列，`Presence` 用于退出前保留挂载，`Sequence` 用于步骤串联，`Stagger` 用于列表错峰。`MotionReveal` 只按外部进度裁剪可见高度，不自行采样进度。

## VirtualList

- 适合任意长度、行高可不同的列表；每个项的尺寸必须预先提供：`v_virtual_list(entity, "id", Rc<Vec<Size<Pixels>>>, |this, range, window, cx| ...)`；横向用 `h_virtual_list`。若每项等高，`gpui_kit::uniform_list` 更省内存。
- 只读取滚动轴方向尺寸：纵向读 `height`，横向读 `width`；交叉轴不声明，默认通过布局第 0 项测量，非代表性时用 `.with_item_to_measure_index(ix)`。`item_sizes.len()` 就是项数，额外索引仍会请求渲染闭包。
- 尺寸表用 `Rc<Vec<Size<Pixels>>>` 存在 Entity 中并克隆句柄，避免每帧重建；与数据长度保持一致；项目大小无法预知时用可靠估计或固定行高并裁剪内容，滚动中测量会导致滚动条跳动与位置漂移。
- 渲染闭包只收到可见 `Range<usize>`（加少量预取），每帧可见范围变化都会运行，因此不要在其中做 I/O、排序、过滤，也不要返回或在闭包内创建 GPUI Entity；读取准备好的数据并返回元素。元素 ID 用索引或稳定业务键，不用返回向量内位置。
- 滚动：`VirtualListScrollHandle` 存 Entity；`scroll_to_item(ix, ScrollStrategy)`（`Top`/`Center`/`Bottom`）即使目标从未渲染也按尺寸表定位；`scroll_to_bottom()` 跟随增长列表；`.track_scroll(&handle)` 绑定；`base_handle()` 取底层 `ScrollHandle`。
- 尺寸行为：`ListSizingBehavior::Auto`（默认）不计算固定尺寸、占用父级给的空间，需有界父级；`Infer` 按项计算。无界父级会尝试布局所有项。滚动条：外层 `div().relative()`，列表 `.size_full()`，叠放 `Scrollbar::vertical(&scroll)`；列表自身不画滚动条。
- 无障碍：保持逻辑顺序、项数与稳定身份，虚拟化后读屏仍能得到连贯列表。

## Dock

Base 的 Dock 是纯数据布局模型加渲染器 trait，**引擎不绘制任何界面**，全部外观由应用提供。

- 模型只有两种容器：`Split`（沿一轴放其他容器，每个槽可有固定尺寸）与 `Tabs`（持有多个面板，一次显示一个，带 `active_index`）。没有叶子变体，面板只能放在 `Tabs` 中；只有单个面板的中心区也是含一个面板的 `Tabs`。四个区域：中心加可选左/右/底 dock，各是一棵独立 `PaneTree`。
- 稳定身份：`NodeId` 标识容器，编辑与规范化后仍保留；`PanelId` 包装面板 Entity 的 `EntityId`，面板在分组/区域间移动不变。树不存 GPUI Entity 句柄。
- 关键类型：`PaneTree`/`PaneNode`/`PaneRef`、`NodeId`/`PanelId`、`DockArea`（持有树、协调实体、路由拖拽与持久化）、`DockLayout`（无需构造实体即可描述布局）、`Panel`（可停靠视图的行为）、`PanelView`、`TabGroup`、`DockAreaRenderer`/`TabGroupRenderer`、`DockContext`/`TabGroupContext`、`DockAreaState`。
- 启动：`DockArea::new("workspace", Some(1), window, cx).with_renderer(Rc::new(MySkin))` 放进 Entity；`set_center(...)`/`set_dock(DockPlacement::Bottom, ...)` 在 Entity 更新中安装布局。`DockArea::new` 需要 `window`/`cx`，不能放 `render`。
- `DockLayout::h_split()/v_split()` + `.child(layout, Option<Pixels>)`、`tabs()`、`panel(entity)`、`active_index(ix)`；槽尺寸是沿分割轴的长度，`None` 与其他未约束兄弟平分剩余空间；全 `None` 则均分。误用（面板加到 split、子项加到 tabs）触发 `debug_assert!` 并被忽略。
- 规范化（每次编辑后迭代到不动点）：空容器移除；单子 `Split` 由子替代并继承槽尺寸；同轴嵌套 `Split` 展平并按比例填满；`active_index` 钳制；中心根始终是 `Split`（即使空），dock 根不受约束。规范化幂等；从不暴露格式错误的树。
- `Panel` 钩子：`panel_name()` 必填且一旦持久化不可更改；`visible(cx)`（默认 true，每帧渲染调用）、`closable(cx)`（仅权限不保证，dock 最后一个分组可拒绝关闭）、`zoomable(cx)`、`on_added_to(group, ..)`、`set_active(active, ..)`（只在实际边沿变化触发，下一 tick 收到帧末净状态，不重复同值；隐藏但占活动槽的面板也收到 true）、`set_zoomed(zoomed, ..)`（只通知正在显示的面板）、`on_removed(..)`（仅关闭或被整体布局替换时；移动分组不会收到）、`dump(cx)`。
- 直接树编辑：`Tabs { node, ix, activate }`、`Split { node, placement, size }`；返回 `EditResult`，`removed_panels` 不包含移动的面板。宿主通常只订阅 `DockEvent`：`LayoutChanged` 每次编辑都发（拖拽每一步都发，持久化前必须 debounce）、`DragDrop { item, target }`；`TabGroup`/`Panel` 事件是请求，由 `DockArea` 实际修改。
- 持久化：`DockAreaState` 可序列化；未注册面板保存为占位符携带原状态，跨版本仍能往返；导出槽尺寸用实际绘制值且不写零。`LayoutChanged` 很频繁，使用去抖、定时或窗口关闭时保存。`DockArea::new` 的 schema version 用于兼容。
- 外观：`DockAreaRenderer` 提供 `frame`、`center_frame`、`split_frame`、`render_split_handle`、`render_dock`、`build_placeholder`、`tab_group_renderer`；`TabGroupRenderer` 提供 `frame`、`content_frame`、`render_tab_bar`、`render_active_panel`、`render_drop_indicator`、`render_empty`。渲染器拿不到拖拽事件或鼠标位置，Base 会把拖拽源、放置命中、焦点与键盘挂到它返回的元素上；`content_frame` 返回元素必须可定位，放置指示器以它为锚点。
- 集成检查：注册所有面板构造器后再 `load`；不放渲染器则只画面板内容；资源释放在 `on_removed`，不要只在 `set_active(false)` 做（离开的面板不会收到 false）；`DockEvent::LayoutChanged` 去抖保存；想保留位置时优先 `visible` 而非移除。`set_bottom_dock_span(...)` 支持 `Center`（默认）/`LeftAndCenter`/`CenterAndRight`/`Full`，仅运行期设置，不改变布局树与持久化。
- GPUI Component 的 `Dock` 是上述 Base Dock 的主题化封装，直接使用时参见组件文档。

## History 与 UndoHistory

- `History<T>`：浏览器式线性位置轨迹。`push` 成为当前并丢弃前进分支；`back()`/`forward()` 返回移动后的当前项，`back()` 到根返回 `None`，前进到历史容量限制会移除最旧活动项；`max_entries` 默认 1000，降低上限立即删除最旧项；`entries()` 从根到当前，`forward_entries()` 从最近前进项到最远；`retain`、`replace_current`、`remove_current`、`clear`。适用于导航位置（如 `NavStack` 用 `History<NavEntry>`）。
- `UndoHistory<T>`：可逆变更事务；`max_undos` 默认 1000；`push` 记录到当前事务或新事务并清空 redo；显式 `start_grouping()`/`end_grouping()` 把一连串变更并入一个事务；`group_interval(duration)` 合并间隔足够近的连续 `push`，成功 undo/redo 结束该时间窗；`undo()` 返回组内变更**最新在前**，`redo()` 返回**原始顺序**；`set_ignoring(true)` 防止回放操作被再次记录；`can_undo`/`can_redo`、`clear`。分组语义更复杂时（如 Input 的输入/删除/选区/IME 组合），用领域专用事务管理器。
- 两者都独立于 GPUI，只返回结果值，是否应用由调用方决定。

## Plot

- `gpui_kit::base::plot`（Component 原样重导出为 `gpui_kit::component::plot`）提供无样式图表基础：`Plot` trait（`paint(&mut self, bounds, window, cx)`）、`PlotElement`（填满容器，执行 prepaint/paint 与悬停管线，绘制 plot 返回的覆盖层）、`#[derive(IntoPlot)]`（Component 提供，Base-only 手写 `IntoElement`）。
- 比例尺：`ScaleLinear`（连续数值；范围可反向 `[height, 0.]`）、`ScaleBand`（离散分类，`band_width()`、`tick`）、`ScalePoint`（线/面积图分类 x）、`ScaleOrdinal`（分类到颜色）。`ScaleLinear` 与图表接受 `PlotValue`：`f32`、`f64`、启用 `decimal` 的 `rust_decimal::Decimal`，不接受整数（线性比例要除法）。
- 形状：`Bar`、`Line`、`Area`、`Arc`、`Pie`、`Stack`、`RadialLine` 与 Sankey 布局 `Sankey`/`SankeyLink`。`Line`/`Area` 用 `.curve(...)`：`Curve::Natural` 默认平滑穿过所有点，`Curve::Linear` 直线，`Curve::StepAfter` 阶跃；`Curve` 在 0.7.0 前名 `StrokeStyle`，`.curve` 曾为 `.stroke_style`。
- 轴、网格、标签：`PlotAxis`、`Grid`、`AxisText`；悬停：`PlotHover`、`TooltipState`。所有填充/描边由调用方给，组件图表在此之上加主题与交互。
- Plot 尺寸跟随父级，父级必须有确定高度；自定义 Plot 必须自己建立命中框/命中映射与无障碍表示。
- 形状缓存按源点与尺寸失效；尺寸或坐标变化时重建；不要在 `paint` 每次重新计算整条路径。

## TextView 与文本选择

- Base 拥有完整 `TextView`（Markdown 与常见 HTML：解析、链接、图片、列表、表格、代码块、滚动、行数限制、插件、选择与复制），不依赖 Component；组件 `TextView` 是兼容重导出并做主题适配。
- 窗口初始化：调用 `gpui_kit::base::init(cx)`（`component::init` 已包含）并在窗口根渲染一个 `TextSelectionLayer`。使用 `gpui_base::Root` 或 `gpui_kit::open_window` 打开窗口时会**自动安装**选择层，不要在自己的内容里再渲染第二个。`TextView` 默认可选；`.selectable(false)` 显式关闭。拖动到视口边缘时共享选择层会自动滚动相关 `overflow_*_scroll` 区域。
- 构造：`TextView::markdown("id", source)`、`TextView::html("id", source)`、`markdown(source)`、`html(source)`；`.scrollable(true)` 填满容器并纵向滚动，否则按内容增长；`.max_lines(n)` 只用于非滚动的预览钳制，且在 fit-content 模式外被忽略。双击选词，三击选段；表格单元格内开始的拖动只选该单元格，表格外开始的拖动可跨表格；`table_actions` 提供整表复制。
- 默认样式 `TextViewStyle::default()` 含前景、弱化色、链接、选择、代码背景、边框、标题、段落、行内代码与表格样式；`TextViewStyle::from_theme(&theme)` 映射 Base 主题令牌；组件提供 `text_view_style(cx.theme())`。`with_heading(|level| StyleRefinement)` 按 1-6 级在默认层级上叠加；表格体行默认无悬停高亮；`with_inherit_text_color(true)` 可让未显式设 `.style()` 的 TextView 跟随容器文本色（浅色差异大时自动反色派生链接/弱化/代码/表格/选择并禁用语法高亮），仅当所有窗口根都设置文本色时启用，Component `Root` 会启用。
- 语法高亮是可选；Markdown 扩展/插件：实现 `MarkdownPlugin` 用 `.plugin(...)`，默认 `is_block() == false` 渲染行内，块插件实现 `render` 并 `is_block() == true`；`MarkdownNode` 提供 `name`、`data::<T>()`、`text`（选择/回退）、`markdown`（回写源码）；块表面不嵌套，只有带注册名称的顶层 blockquote 才成为表面。YAML frontmatter 默认关闭。行内 math 语法默认解析，但无插件声明时按原始 `$...$` 显示，块 `$$` 无插件时回退为代码块。行内对象按整体选择（双击选整个对象，三击选混合行）；异步资源用 `TextViewState` 缓存后 `invalidate_inline_layout(cx)`，不要同步加载内核；按 source/font/theme 键丢弃过期结果。
- 选择与更新：流式更新按块比较并只淡入变化 glyph，只为活跃更新请求帧；范围高亮是绘制而非 shaping，不改变布局，HTML 不支持范围高亮。样式/高亮/字体/宽度变化时已完成的选择保留逻辑文本范围与复制载荷；替换源或解析器配置会清除选择。选择复制可用 `SelectionFormat`；`SourceAcrossStyles` 仅在跨样式（如粗体两侧或多块）时复制 Markdown 源。自定义富文本用 `Paragraph::with_leaf_key` / `CodeBlock::with_leaf_key`（键在集合范围内唯一）、`RenderContext::new(style)` 或 `from_app(cx)`、`render_with_id` 稳定 ID、在自定义元素 prepaint 中取所需叶子并替换几何；装饰为半开范围、文本背景绘制在字形后。
- 链接与任务列表：`on_link_click` 接管链接路由并禁用默认打开 URL；任务列表默认只读，`on_task_toggle` 回调给出 `checked()`、`item_range()`、`marker_range()` 并自行更新源。图片源中 `http(s)://` 走 HTTP 客户端，`data:` 原地解码，其他 URI（相对路径、`file://`、自定义 scheme）原样交给 URI/资源加载器，TextView 自身不读文件系统或资源包。
- 无障碍/选择：文本选择是一个窗口级共享引擎，见下节；`TextSelection` 与 `TextSelectionLayer` 保持根层唯一。

TextSelection 自定义参与者：

1. 每个窗口根保留一个零大小 `TextSelectionLayer`（首位，仅一个；`Root` 已提供时不要重复）。`TextSelection::activate_scope` 在首次 prepaint 前调用会暂存到层绑定窗口状态。
2. 每个独立可选文本参与者拥有一个跨渲染稳定的 `TextSelectionHandle`，不要每帧新建。
3. `prepaint` 调用 `TextSelectionHandle::register`，提供 `bounds`（窗口坐标内容视口）、`text_bounds`（可见有字形区域，空白拖动不启动选择）、`document_order`（跨参与者稳定顺序，勿依赖 HashMap 或偶然绘制顺序）、`with_scroll_offset`、`with_scope`。
4. `paint` 把布局后的 `TextSelectionRun` 交给 `handle.update_runs`，返回的 `TextSelectionProjection` 给出各 run 的选中 UTF-8 字节范围；在字形**之前**绘制高亮。
5. `TextSelection` 查询/控制窗口选择；`selected_text` 在释放窗口与句柄状态租约后调用复制回调，回调可安全读写选择状态。
6. 高级适配：`refresh_window_on_change`（仅重绘所属窗口并返回订阅，按需保存或 `detach`）、`subscribe`（`TextSelectionEvent`）、`copy_with`（虚拟化内容复制）、`set_fallback_copy_text`、`resolve_content_key_with`（虚拟内容端点稳定键）、`focus_with`、`clear_with`、`set_local_selection`。
7. 作用域：只有活动 `TextSelectionScopeId` 中的句柄参与；模态内容可用显式作用域隔离；`.text_selection_scope(scope)` 在子树渲染时覆盖显式作用域。
8. 触控：参与者在 prepaint 调 `prepaint_touch_handles`，paint 末尾（register 后）调 `paint_touch_handles` 并用选择色绘制；通过 `with_selection_edges` 报告端点位；绘制触控菜单者每帧用 `TextSelection::register_touch_ui(bounds, window, cx)` 注册自身矩形，菜单内按下不会清除选择；Component `Root` 已绘制该菜单。

编辑器基础：Base `InputState`/`TextareaState`/`EditorState` 拥有编辑、选区、IME、撤销、验证、掩码与搜索；`Input`/`Textarea`/`Editor` 是值型呈现组件，状态 Entity 必须由视图长期持有并只创建一次。需产品样式时用 Component 的对应组件；Base 自带默认 `InputEditorStyle` 与文本测量，应用可提供 `InputEditorStyle`、折叠图标渲染器、补全/悬停/签名帮助等 provider trait。编辑器快捷键与选项详见基础原语索引。

## 常见基础错误

- 把 `ColorTokens` 或样式写死进 Base 控件：Base 本身不决定产品视觉。
- 在 `render` 中构造 `VirtualList` 的尺寸向量、创建面板 Entity 或创建编辑器状态 Entity。
- 把 `DockAreaRenderer` 当样式覆盖层：不提供渲染器时只显示面板内容。
- 保存 `DockEvent::LayoutChanged` 不做去抖；或只在 `set_active(false)` 释放面板资源。
- `TextView` 在没有 `TextSelectionLayer` 的窗口中使用但自行又挂了一个层；或重复安装选择层。
- 在自定义文本参与者中每帧重建 `TextSelectionHandle`，或用绘制顺序/哈希顺序作为 `document_order`。
- 把 `Plot` 放进没有确定高度的父级；或在 `paint` 中每次重建不变路径。
