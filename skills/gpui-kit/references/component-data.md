---
name: gpui-kit-component-data
description: GPUI Component 数据与高级组件：Chart、Plot、DataTable、Table、Diff、List、Tree、VirtualList、Dock、GridLayout、Tabs、Carousel。
---

# 数据与高级组件

## 图表

`chart::{LineChart, BarChart, AreaChart, ScatterChart, PieChart, RadarChart, RadialBarChart, CandlestickChart, SankeyChart}`。`plot` 模块（`component::plot`）重导出 Base 绘图基础：`scale::{Scale, ScaleLinear, ScaleBand, ScalePoint, ScaleOrdinal}`、`shape::{Bar, Stack, Line, Area, Pie, Arc}`、`PlotAxis`、`AxisText`；数据形状与自定义图见 Base Plot。所有图表遵循主题（网格线为 `chart.grid`，缺省是半透明 `border`；坐标轴、标签与系列颜色来自主题/配置）。

- 类型：折线（单/多线、刻度控制、轴与参考线）、柱状（分组/堆叠、渐变填充、对齐、圆角、负值、值轴、标签与间距）、面积（堆叠、样式、固定 y 轴 `y_domain`、未完成系列 `point_count`）、散点（多系列、定制）、饼/环图、雷达（多系列、元素标签）、径向柱（仪表）、K 线（涨跌色、叠加价格线、y 轴）、Sankey（节点对齐、自定义标签、大数值压缩）。
- 默认与边界：Area/Line 默认 y 轴从 0 适配，`y_domain` 固定范围时数据裁剪到图内并保留最高值上方 10px 余量；`min == max` 不绘制，平坦序列要加宽范围；自然曲线可能越出极值点，紧范围优先 `linear`。径向柱 `max_value` 默认取数据最大值，超过最大值截断，零、负数与非有限值只画轨道不画柱。Sankey 节点高度线性反映流量，范围过大时 `.value_scale(SankeyValueScale::Sqrt)` 压缩同时保持子节点与父节点填充一致。柱状 `padding_inner` 默认 0.4、`padding_outer` 默认 0.2（占 band 比例）；`min_length` 给空桶保留最小像素桩；`tick_margin` 控制刻度步长。
- 悬停与提示：折线/面积显示十字线与各系列圆点；散点高亮最近点并显示每系列行；柱状高亮当前柱并淡化其他；饼图扇区抬升并淡化其他，提示用 `tooltip_value` 可覆盖原始值与占比文本（如已是比例的原始值默认读作 `0.35 (35.0%)`）；雷达在悬停辐条上显示每系列点；径向柱只保留悬停柱颜色；K 线高亮悬停蜡烛并列出开高低收及可用线值；Sankey 保留悬停节点连线颜色并显示名称与吞吐量（`tooltip_name`/`tooltip_value`）。`tooltip_value` 替换饼图行文本；需要表格等自定义布局用 `tooltip_content` 从数据绘制整块内容（此时标题与行文本选项不再适用）。`name` 是度量名不能代替扇区/节点身份；`label` 会画在环外（或节点旁），不要只拿它当提示标题。
- `interactive(false)` 完全移除悬停层与命中框（用于纯装饰图表或被其他内容覆盖的图表）；图表的出现动画可关闭；大系列/频繁更新时使用缓存、拆分视图并测量；自定义绘图实现 `Plot` trait，组件提供 `#[derive(IntoPlot)]`。
- 数据量管理：大数据集考虑重采样/抽稀与缓存；实时更新只通知包含图表的窄视图，避免整页重绘。

## 数据表与表格

- `table::{DataTable, TableState, TableDelegate, Column, ColumnSort, ColumnFixed, TableEvent, ...}`：高性能数据表，支持虚拟滚动、列排序（单/多列与优先级指示）、过滤、列宽调整/移动/固定（左固定列在前、右固定列在后）、行/列/单元格选择、键盘导航、上下文菜单、自定义单元格、无限加载/分页与无障碍。`Column::new(key, name).width(...).sortable().ascending()/descending().text_right()/text_center().fixed(ColumnFixed::Left/Right).resizable(bool).movable(bool).selectable(bool).min_width(...).max_width(...).paddings(...)`；`max_width` 默认 1200px。`TableState::new(delegate, window, cx)`，`DataTable::new(&state)`。
- `TableState`：`cell_selectable(bool)`、`row_selectable(bool)`、`col_selectable(bool)`、`multiple(bool)`、`selected_rows(cx)`（O(rows)）、`set_selected_rows`、`is_row_selected(row_ix, cx)`（O(1)）、`selected_row_count(cx)`（O(1)）、`selection_events()`、`selection()`/`set_selection(TableSelection)`（`None`/`Row`/`Column`/`Cell`）、`selected_cell`/`selected_cells`/`set_selected_cell`、`selected_row`/`selected_col`、`clear_selection`、`scroll_to_row`/`scroll_to_col`、`col_width`、`fit_col`。`fit_column` 的 delegate 钩子测量列内容宽度；`fill_column` 返回 true 的列平分剩余宽度（仍不小于 `min_width`，列会滚动而非被压低；多个填充列均分；用户调整过的列保持宽度直到 `TableState::refresh`；最后空列在填充时省略）。可冻结前导行；排序由 delegate 实现。
- 多选手势：单击选中该行；Cmd/Ctrl-click 增减；Shift-click 或 Shift+方向/Home/End/PageUp/PageDown 从锚点选连续范围；Cmd/Ctrl+Shift-click 把范围并入；Cmd/Ctrl+A 选择所有当前行（包含之后新增行）；Escape 清空。过滤隐藏的行仍保持选中，重新显示时恢复。单元格选择：单击选中，方向键在单元格间移动，Shift+click / Shift+方向等选单元格范围，拖动选择并边缘滚动，Cmd/Ctrl+A 选全单元格，Cmd/Ctrl+C 复制所选（跳过不可选列），Escape 清空；`TableState::cell_selectable(true)` 启用，`multiple(true)` 允许范围；非可选列设置 `Column::selectable(false)`；`TableSelection` 统一描述当前选择。事件：`SelectRow(usize)`、`DoubleClickedRow(usize)`、`SelectColumn(usize)`、`SelectCell(r,c)`、`DoubleClickedCell(r,c)`、`RightClickedCell(r,c)`、`RightClickedRow(Option<usize>)`、`ColumnWidthsChanged(Vec<Pixels>)`、`MoveColumn(from,to)`。`SelectionChange` 仅在选择/锚点/键盘行实际变化时由 `selection_events()` Entity 发出。
- 键盘：行选择模式下上下移动行、左右移动列、Home/End 首尾行、PageUp/PageDown 翻页、Escape 清除；单元格模式在列内上下、行内左右、Home/End 当前行首尾单元格、PageUp/PageDown 列内翻页、Escape 清除。滚动回弹在 iOS/Android/macOS 默认开启，桌面其他平台默认关闭，减少动态效果关闭位移；表头与滚动条固定。
- `table::{Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption}`：无状态静态表格。`Table::new().child(TableHeader::new().child(TableRow::new().child(TableHead::new().child("Name"))))...`；`TableHead/TableCell` 的 `.w(...)`、`.text_center()`、`.text_right()`，默认 flex-1；`TableRow::hover(f)` 设置悬停样式，`TableRow::id(id)` 在行可重排时提供稳定身份（默认按位置）；同样支持 `Sizable` 与 `Styled`。小规模静态数据用 Table；需要虚拟化、排序、列操作、选择、键盘、无限加载时用 DataTable。
- 无障碍：给 Table 根提供可访问名称（可见 caption 不自动命名根）；表头、行、单元格角色由组件建立，排序与选择控件分开暴露。

## Diff

`diff::{Diff, DiffAnnotation, DiffChangeIndicator, DiffConflictResolution, DiffDecoration, DiffFile, DiffGutterMarker, DiffHoverHighlight, DiffHunkSeparator, DiffInlineUnit, DiffLinePosition, DiffLineRange, DiffMode, DiffParseOptions, DiffSide, DiffSpanHighlight, DiffState, DiffTextPosition, ...}`。

- 用于只读 patch 展示（代码评审、AI 变更预览）；应用从 Git/AI 等获取补丁，`DiffFile::parse(patch)?` 返回 `Result<Vec<DiffFile>, DiffParseError>`（支持统一 diff、Git diff、`git format-patch`、`diff.noprefix`、`diff.mnemonicPrefix`），`DiffState::new(files, cx)` 放进 Entity 长期持有；`Diff::new(&self.diff).h(rems(24.)).w_full()` 只构造呈现。支持新/删/改/重命名/复制状态与路径、多个文件虚拟化列表、单个文件或自有文件列表、Git 历史示例、合并冲突（`DiffConflictResolution`）、显示模式与上下文、源码坐标与导航、选择/复制、替换文件、外观/文件头/标注/装饰与 gutter 标记、行内/范围高亮、悬停高亮。
- 不要每次渲染解析补丁或重建状态；大补丁在后台解析，只安装仍属于当前补丁修订的结果；`parse` 对 6.5MB/200 文件约 15ms；Diff 是只读展示，编辑源码用 `Editor`。

## List、Tree 与 VirtualList

- `list::{List, ListState, ListDelegate, ListItem, ListEvent, ListSeparatorItem}` + `IndexPath`：通用列表。实现 `ListDelegate`（`Item = ListItem`，`items_count(section, cx)` 等）放入 `ListState`；支持分节（items_count 为 0 的分节自动隐藏标题与页脚）、不等高项（默认测量一项后所有项同高，不等高需返回高度信息）、图标/操作项、搜索（含远程搜索去抖）、加载状态、无限滚动、事件、多选、不同行样式、拖拽重排与自定义空状态；配置项控制滚动/选择行为。多选手势：单击选中；Cmd/Ctrl-click 增减；Shift-click / Shift+方向跨节范围；Cmd/Ctrl+Shift-click 并入范围；Cmd/Ctrl+A 选全部（含之后新增）；Home/End 只选首/尾项；PageUp/PageDown 翻页选；Escape 清空。禁用项永不被选中，点击无动作，键盘与范围选择跳过；`ListItem::disabled` 只改外观，完整禁用需 delegate 同时拒绝。`selection_events()` 返回的 Entity 只在选择变化时发 `SelectionChange`；自定义 delegate 应使用回调传入值而非自己缓存的副本。滚动回弹同上。
- `tree::{tree, TreeEntry, TreeEvent, TreeItem, TreeState}`：虚拟化层级树。`TreeState::new(cx).items(vec![TreeItem::new("src","src").expanded(true).child(...)])` 放入 Entity；`tree(&state, |ix, entry, selected, window, cx| ListItem::new(ix)...)` 渲染。`TreeItem::new(id, label).child/children(...).expanded(bool).disabled(bool)`，`is_folder()`、`is_expanded()`、`is_disabled()`；`TreeEntry` 暴露 `item()`、`depth()`、`is_folder()`、`is_expanded()`、`is_disabled()`。`TreeState`：`set_items(items, cx)`、`selected_item()`/`set_selected_item(...)`、`selected_entry()`、`selected_index()`/`set_selected_index(ix, cx)`、`multiple(bool)`、`selected_indices()`/`set_selected_indices(indices, cx)`、`selection_events()`、`scroll_to_item(ix, strategy)`、`focus(window, cx)`、`focus_handle(cx)`。支持文件树图标、动态懒加载、多选、禁用项、程序化控制、搜索过滤/延迟加载。多选手势：单击选中并展开/折叠文件夹；Cmd/Ctrl-click 增减不展开；Shift-click / Shift+上下从锚点选可见范围；Cmd/Ctrl+Shift-click 并入；Cmd/Ctrl+A 选所有包括折叠内与之后新增；禁用项不能被选中，Shift 范围跨过禁用项时跳过；`selected_indices()` 只报告当前可见项；`SelectionChange` 仅在选择变化时发。键盘：上下移动、左折叠或移父、右展开、Home/End 首尾（跳过禁用）、Shift+上下扩展、Cmd/Ctrl+A 全选（多选）、Enter 切换展开、字母跳到以该字母开头的可见项、Space 可配置。绘制焦点环需单独判断 `focus_handle.is_focused`。滚动回弹同上。
- `component::{v_virtual_list, h_virtual_list, VirtualListScrollHandle, scroll::{Scrollbar, ScrollbarState, ScrollbarAxis}}`：组件层虚拟列表封装；尺寸表、可见范围闭包、滚动句柄与 Base `VirtualList` 契约一致；适合 >50 项的数据。最佳实践：预计算尺寸、稳定键、避免在渲染闭包堆计算、渲染回调尽量轻、批量合并数据变化、仅创建可见项元素。内存管理通过只渲染可见范围与复用元素实现；不要为每行创建长期 Entity。

## Dock（Component）

- 组件 Dock 在 Base Dock 的纯数据模型、布局计算与拖拽行为之上提供主题化标签、分栏与面板外观。使用 `gpui_kit::component::dock::{DockArea, DockLayout, DockSkin, BasePanel, Panel, PanelEvent, panel_handle}`。
- 创建：`let (dock_area, dock_skin) = DockSkin::dock_area("main-dock", Some(1), window, cx);` 把 `Entity<DockArea>` 与 `Rc<DockSkin>` 存到工作区视图；版本号对应应用布局 schema，不兼容旧布局时递增。
- 面板实现 `BasePanel`（持久化身份：`panel_name()` 返回永不变的名字）与 `Panel`（`title(&mut self, window, cx) -> impl IntoElement` 及标签/工具栏呈现），同时 `EventEmitter<PanelEvent>`、`Focusable`、`Render`；用 `panel_handle(entity)` 包装后交给 `DockLayout`，以保留 Component 面板外观。
- 布局：`DockLayout::h_split().child(DockLayout::tabs().panel_view(panel_handle(files), cx), Some(px(240.))).child(DockLayout::tabs().panel_view(panel_handle(editor), cx), None)`；与 Base 相同支持嵌套 split/tabs、拖放、边缘 dock、缩放、锁定、持久化与多区域。需要底层自定义渲染器时用 Base Dock API。
- 恢复/持久化、渲染器钩子、事件与生命周期契约见基础系统 Dock；`DockSkin` 可保留并调整外观。

## GridLayout（Component）

- `grid_layout::{GridArea, GridItem, GridLayoutEvent, GridLayoutState, grid_drag_handle, grid_layout}`；行为与 Base Grid Layout 相同，`grid_layout("dashboard", &state, cx)` 追加主题化外观。
- 默认规则：`cols` 12；`compaction: Some(Axis::Vertical)`（向该轴向上/左浮动；`None` 保持原位）；`prevent_collision: false`（false 时推开其他项，true 时拒绝碰撞的移动/缩放）；`draggable: true`；`resizable: true`；每项可 `set_*` 动态设置（例如查看/编辑模式切换 `set_draggable`）。行列与间距通过元素 `.row_height(rems(3.))`、`.gap_4()`（组件默认使用主题 medium 间距，可 `.gap/.gap_x/.gap_y` 覆盖；行高默认 2.5rem 随应用缩放）。
- `GridArea` 零基 `col`/`row` 与 `col_span`/`row_span`；`min_span`/`max_span` 限制拖拽调整；`locked(true)` 不可移动/缩放且不被推开，其他项绕行；没有区域的项不绘制；同 id 的 `GridItem` 放入对应区域。网格宽度随容器、高度随行数，超出窗口放入滚动区域。
- 持久化：`GridArea` 可 Serde；订阅 `GridLayoutEvent::Change(areas)` 保存，`default_areas` 或 `set_areas` 恢复；`Change` 只在提交后发（拖拽/调整释放、键盘操作、`move_item`/`resize_item`），`Select` 只在选中变化发；回收/拖拽回调不要每帧写盘。主题化外观与键盘模型同 Base：方向键移动、Shift+方向调整、Tab 切换选择、Escape 取消拖拽；窄窗口 `.reflow(cols)` 只读展示，不写回布局。

## Tabs 与 Carousel

- `tab::{Tab, TabBar}`：`TabBar::new("tabs").selected_index(0).on_click(|selected_index, _, _| ...).child(Tab::new().label("Account")).child(...)`。变体：默认、`underline()`、`pill()`、`outline()`、`segmented()`、`folder()`；尺寸 `xsmall/small/medium/large`；`Tab::label/icon/prefix/suffix/disabled/selected/on_click`，`TabBar` 的 `prefix/suffix/last_empty_space/track_scroll/menu(bool)/context_menu(fn)/max_width(width)`。`max_width` 对 `.label()` 文本截断加省略号，图标标签不受影响，前后缀元素不截断（标签先让位），更多菜单保留完整文本；用 `.child()` 自定义内容的标签只施加宽度限制，需要自行 `truncate()`。`TabBar.on_click` 设置后忽略单个 Tab 的 `on_click`；关闭按钮需 `stop_propagation`，否则点击也触发 Tab 选择。键盘：左右移动并首尾环绕（RTL 对称）、Home/End 首尾可用标签、Enter/Space 激活。`menu` 在标签多时提供下拉选择，溢出自动滚动。无障碍需暴露选中标签与对应面板。
- `carousel::{Carousel, CarouselContent, CarouselEvent, CarouselItem, CarouselNext, CarouselPagination, CarouselPaginationItem, CarouselPrevious, CarouselState}`：`CarouselState::new(item_count)` 放进 Entity，所有部件共享同一状态；`Carousel::new("id", &state).child(CarouselContent::new(&state).child(CarouselItem::new("id", index, &state).child(...))).child(CarouselPrevious::new(&state)).child(CarouselNext::new(&state))`。内容视口与吸附布局由 `CarouselContent` 拥有，`CarouselItem` 标识逻辑幻灯片；状态项数必须等于直接 `CarouselItem` 子项数，状态与滚动句柄只属于一个视口。支持水平/垂直（`CarouselState::new(n).with_axis(Axis::Vertical)`）、循环、受控选中、`CarouselEvent` 事件、分页指示器（`CarouselPagination`/`CarouselPaginationItem`）、控件尺寸、自定义控件、键盘与指针/触控手势。多列显示通过 `CarouselItem` 的 `flex_basis(relative(1./3.))` 控制，内容轨道与项使用配对负边距/内边距（水平默认 `ml_neg_4`/`pl_4`，垂直 `mt_neg_4`/`pt_4`），根的流式子项纵向排列且间隔 16px；根可 `w_full().max_w_96()` 约束宽度，仅内部轨道间距用 `track_style`。
