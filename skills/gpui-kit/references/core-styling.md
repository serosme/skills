---
name: gpui-kit-core-styling
description: GPUI Kit 样式与布局：Styled 方法族、主题令牌、rem 缩放、flex 与滚动陷阱、几何类型与颜色。
---

# 样式与布局

## Styled 构建器

`Styled` 提供类 Tailwind 的流式方法，值与类型由 GPUI 校验；大多数布局可直接用 builder 表达。

| 类别 | 常用方法 |
| --- | --- |
| 显示 | `block`、`flex`、`grid`、`hidden`（不占布局）、`invisible`（占位不绘制）、`visible` |
| Flex | `flex_row`、`flex_col`、`flex_wrap`、`items_start/center/stretch/baseline`、`self_*`、`justify_start/center/between/end/around/evenly`、`content_*`、`flex_1`、`flex_auto`、`flex_none`、`flex_grow_*`、`flex_shrink_*`、`flex_basis` |
| Grid | `grid_cols`、`grid_rows`、`grid_cols_min_content`、`col_span`、`col_start`、`row_span`、`row_start` |
| 间距 | `gap_2`、`gap_x_2`、`gap_y_2`、`p_4`、`px_3`、`py_2`、`pt/pb/pl/pr_*`、`m_*`、`mx/my_*`、`m_auto` |
| 尺寸 | `w`、`w_full`、`h`、`h_full`、`size_4`、`min_w`、`min_w_0`、`max_w`、`min_h`、`min_h_0`、`max_h`、`aspect_square`、`aspect_ratio` |
| 定位与溢出 | `relative`、`absolute`、`inset`、`inset_0`、`top/right/bottom/left`、`overflow_hidden`、`overflow_x_hidden`、`overflow_y_hidden`、`scrollbar_width` |
| 颜色与边框 | `bg`、`text_color`、`border_color`、`border_1`、`border_t/r/b/l_1`、`border_x/y`、`border_dashed`、`rounded`、`rounded_lg/full` |
| 排版 | `font_family`、`font_weight`、`italic`、`text_size`、`text_xs/sm/base/lg/xl/2xl/3xl`、`line_height`、`whitespace_nowrap`、`text_ellipsis`、`truncate`、`line_clamp`、`underline`、`line_through` |
| 效果 | `shadow_sm/md/lg/xl`、`opacity`、`cursor_pointer`、`cursor_text`、`cursor_*` |
| GPUI 专有 | `font`（类型化 `Font`）、`min_size`、`max_size`、`text_bg`、`text_ellipsis_start/middle`、`debug`、`style()`、`text_style()` |

- `.px_3()` 等数字后缀按 rem 计算；`p_4` = 1rem，`gap_2` = 0.5rem。直接写 `px(...)` 只用于物理/平台边界、测量的运行几何、栅格/数据颜色或主题定义。
- `line_height(1.45)` 的裸数字是倍数，不是像素；字符串按普通长度语法，如 `line_height("18px")`。
- `.when(...)`、`.when_some(...)`、`.map` 等来自 `FluentBuilder`，通常需要 `use gpui_kit::prelude::*;` 或对应 trait。小条件用 `.when`；结构差异大用普通分支。
- 普通 `Styled` 没有 `z_index(...)`；后绘制的兄弟节点压住先绘制的。绝对定位子项不占布局空间，父级需要 `.relative()`。

## 布局与滚动规则

- `h_flex()` 默认在交叉轴**居中**子项，`v_flex()` 保留 flex 默认的拉伸。整高列放进 `h_flex` 时必须给列 `h_full()`，或给行 `.items_stretch()`；否则列高按内容收缩并居中，顶部标题被裁掉。
- 固定侧栏与弹性内容：侧栏 `.w_64().flex_shrink_0()`，内容 `.flex_1().min_w_0()`。
- 顶栏 + 滚动内容：列有确定高度，滚动子项 `.flex_1().min_h_0()`。普通 flex 子项只有在自身 overflow 非 visible 或显式 `min_w_0`/`min_h_0` 时才能收缩到内容最小尺寸以下。
- 每个可滚动区域只有一个所有者。`Scrollable` 为自己的包装解除最小尺寸；如果 `Scrollable` 与 flex 容器之间还有普通 `div`，该 `div` 仍需要 `min_h_0()`/`min_w_0()`。
- 原始 `overflow_y_scroll()`/`overflow_x_scroll()` 只按**直接子节点**的布局 bounds 计算滚动范围，更深层溢出不计入。直接子节点在滚动轴上用 `size_full()`/`h_full()`/`w_full()` 会把范围压成 0，内容被裁剪却无法滚动；让滚动内容按内容定高（如不带 `size_full()` 的 `v_flex()`），或改用 `Scrollable`（其内容包装使用 `min_h_full()`/`min_w_full()`）。
- 把 `Scrollable` 挂到真正拥有面板、编辑器或窗口视口的元素上，让滚动条贴齐区域边缘；内边距放在滚动所有者内部，不要用带 padding 的容器包住滚动所有者。滚动条出现在内容与面板边界之间通常说明所有者或 padding 层放错了。
- 避免嵌套滚动；滚轮输入路由到预期轴。`overflow_hidden()` 会裁剪向外扩散的焦点环：布局尽量留出物理空间，必须裁剪时使用主题焦点环策略或保留聚焦边框。

## 主题与语义令牌

读取当前主题需要 `ActiveTheme` trait：

```rust
use gpui_kit::component::ActiveTheme as _;

div()
    .bg(cx.theme().background)
    .text_color(cx.theme().foreground)
    .border_1()
    .border_color(cx.theme().border)
    .rounded(cx.theme().radius)
```

- 语义色角色包括：`background`/`foreground`、`surface`/`surface_foreground`、`primary`/`primary_foreground`、`secondary`/`secondary_foreground`、`muted`/`muted_foreground`、`accent`/`accent_foreground`、`selection`、`destructive`/`destructive_foreground`、`border`、`input`、`ring`，以及 `group_box`、`popover`、`sidebar` 等场景角色和对应前景。
- 颜色按含义用：`primary` 只给决策区默认提交动作；`danger`/`warning`/`success`/`info` 只表达对应状态，不做装饰；`muted` 给辅助信息；不要假设 `foreground` 永远是黑色或 `background` 永远是白色。
- 应用 UI 不得出现原始 hex、`rgb`/`rgba`、`hsla`。新应用自有呈现优先使用 `Theme::semantic_tokens()`（通用色角色加 radius、spacing、typography、shadow 标尺）；旧的组件专属主题值仍存在，仅供兼容，不是新扩展点。
- 通过 `Theme::update(cx, |theme| ...)` 修改全局 GPUI Component 主题；它会在闭包后同步 `colors`、可渲染渐变 `tokens` 与 Base 投影，并刷新所有窗口。`Theme::change(...)` 用于完整主题切换（如明暗模式）。
- 不要直接改 `Theme::global_mut(cx)` 的局部字段：那只会更新触碰的字段，不同步 Base 的滚动条/调整手柄投影，也不刷新窗口。必须局部修改时自行从 `colors` 推导 `tokens`、调用 `Theme::sync_base(cx)` 并刷新窗口。
- 间距与阴影注意：`Theme::spacing_tokens()` 投影默认标尺，且 `Theme::apply_semantic_tokens(...)` 不保存自定义 spacing/elevation；需要自定义这两类标尺的应用必须自己保留完整的 `SemanticThemeTokens` 并传给组件，不能指望之后 `cx.theme().semantic_tokens()` 读回来。

## 基础字号即应用缩放（rem）

Component `Root` 在渲染前调用 `window.set_rem_size(cx.theme().font_size)`，所以主题基础字号同时是整套 rem 标尺的基准：

```rust
Theme::update(cx, |theme| theme.font_size = px(18.));
```

- 基础字号本身用像素，因为它是锚点；后代 UI 用相对辅助方法响应缩放，不要用固定 `px(...)`。固定像素的文字搭配固定像素 padding/图标会只放大一半。
- 任何由已解析布局得到的缓存都必须把 `window.rem_size()` 纳入失效键（可经由随它变化的修订号），包括换行行高、文本 shaping、虚拟列表测量、弹层/对话框几何、随文字缩放的图标与画布度量。
- Dock 的“缩放到单个分组”是布局状态，不能修改窗口 rem 大小。

## 几何与坐标

| 类型 | 字段/含义 |
| --- | --- |
| `Point<T>` | `x`, `y` |
| `Size<T>` | `width`, `height` |
| `Bounds<T>` | `origin: Point<T>`, `size: Size<T>` |
| `AbsoluteLength` | `Pixels` 或 `Rems` |
| `DefiniteLength` | `AbsoluteLength` 或父级比例 |
| `Length` | `DefiniteLength` 或 `Auto` |

- 布局阶段（`request_layout`）只有样式长度；`prepaint` 才有本帧解析后的 `Bounds<Pixels>`；`paint` 用解析几何绘制。要命中测试就在 `prepaint` 插入 `Hitbox`，不要提前猜坐标。
- 坐标原点：指针事件与 `visual_viewport_bounds()` 使用窗口局部逻辑像素；`window.bounds().origin` 使用全局显示空间。不要直接比较指针位置和保存的全局窗口原点。
- `window.scale_factor()` 把逻辑像素换算为设备像素，只在真正需要设备像素的平台边界使用；不要拿它缩放 GPUI 布局。
- `Pixels` 区分逻辑像素与整数/浮点；`size(px(800.), px(600.))`、`rems(2.5)` 等类型化长度避免单位混用。
- 颜色用 `Hsla` 或 `Rgba`，首选主题语义色；`Hsla::blend` 会经 RGBA 混合，`Rgba::blend` 仅按叠加 alpha 插值 RGB 并保留接收者 alpha，不应当作通用半透明合成公式。
- 绘制前在 `prepaint` 计算并缓存解析后的几何；不要在 paint 中反复做昂贵测量或重新 tessellate。
