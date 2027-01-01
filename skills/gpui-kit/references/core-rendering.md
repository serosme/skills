---
name: gpui-kit-core-rendering
description: GPUI Kit 渲染细节：Element 三阶段、自定义绘制、TextSystem、动画与 Motion、SharedString。
---

# 渲染、绘制与动画

## Element 与类型擦除

| 类型 | 用途 |
| --- | --- |
| `Element` | 实现底层布局与绘制生命周期 |
| `IntoElement` | 把值转换为元素，使字符串、组件、Entity 等可传给 `.child(...)` |
| `AnyElement` | 擦除具体元素类型，用于异构集合、条件分支、具名插槽和存储的子元素 |

- 同一分支类型相同就保留具体类型，只在确实需要不同元素类型时转为 `AnyElement`。
- 大多数应用用 `RenderOnce` 或 `Render` 组合内置元素；只有在需要自定义布局算法、命中测试、文本 shaping、路径绘制或性能敏感原语时才实现 `Element`。内置 `Input`、`TextView`、图表路径是直接实现 `Element` 的典型。
- `.canvas` 提供每帧两个 `FnOnce` 回调，可用于简单自定义绘制；回调不能保存 `&mut Window`/`&mut App` 引用到后续帧，需要跨帧的绘制数据放 Entity 或窗口键控状态。

## 三阶段职责

| 阶段 | 负责 | 关键约束 |
| --- | --- | --- |
| `request_layout` | 声明尺寸、内边距、子布局；测量固有内容 | 只有样式长度，没有最终 `Bounds<Pixels>`；返回 `LayoutId` 与供后续阶段使用的 `RequestLayoutState` |
| `prepaint` | 用解析后的 bounds 计算文本行、路径、裁剪几何、命中框；决定虚拟化可见子项 | 命中框必须在此插入；结果存入 `PrepaintState` |
| `paint` | 提交 quad、glyph、path、image；注册本帧指针/滚动/键盘监听器 | 复用 prepaint 几何，不要重复布局或测量；绘制顺序决定遮挡 |

- `RequestLayoutState` 会传给 `prepaint` 与 `paint`，`PrepaintState` 传给 `paint`。这些是帧内阶段状态，不是应用状态；长期状态放 Entity，小而需跨帧的元素状态绑定稳定 `ElementId`。
- 组合子元素时必须让子元素先 `request_layout` 得到 `LayoutId`，再传给父级 `window.request_layout(style, [child_layout], cx)`；随后依次调用子元素 `prepaint` 与 `paint`，否则子元素不参与布局或不可见。
- 只画像素不会获得交互或语义：`paint_quad` 可见不代表可点击；需要命中框、监听器与无障碍节点。命中框由 `prepaint` 的 `window.insert_hitbox(bounds, HitboxBehavior::Normal)` 建立，普通 `Normal` 命中框不会自动阻挡后面的命中框；需要阻挡时用 `BlockMouse` 或 `BlockMouseExceptScroll`。
- 自定义 `Element` 需要自己处理 `ElementId`、交互特性（`InteractiveElement` 提供命中框、鼠标监听、焦点跟踪、Key Context 与 Action 处理，但不会自动赋给自定义 `Element`）以及无障碍语义。
- 元素身份是键控路径而非本帧对象指针；`Element::id()` 返回 `ElementId` 时才建立跨帧稳定身份，不需要身份就不要加 ID。
- `canvas` 回调拿到的 bounds 只建立坐标原点，不会自动裁剪绘制；超出 canvas 的路径需要 content mask 或容器裁剪样式。

## 自定义绘制与路径

- 输入坐标通常转成相对画布原点的点保存；绘制时再加回**当前帧**的解析原点，否则画布移动后线会偏移。只保存单点不构成线，拖动至少需要两个采样点。
- GPUI 路径构建器与 SVG 路径对应：`move_to`（M）、`line_to`（L）、`curve_to`（二次 Q）、`cubic_bezier_to`（三次 C）、`arc_to`（A）、`close`（Z）。`PathBuilder::build()` 可能返回错误，不要静默丢弃。
- 路径 tessellation 有成本：源点与尺寸不变时复用已建路径；缓存了绝对窗口坐标的路径在移动后必须失效。简单矩形优先用 `paint_quad` 或 styled `div()`。
- 裁剪、命中框与无障碍是三个独立契约：`window.with_content_mask` 只裁剪绘制；图表点交互还需命中框或等价指针映射；语义图表还需要无障碍表示。
- 绘制阶段需要的数据在 `prepaint` 准备好；不要在有绘制意义的回调里修改无关应用状态或执行昂贵计算。

## TextSystem

`TextSystem` 负责字体解析（含回退）、UTF-8 文本与带样式 `TextRun` 的 shaping、按可用宽度换行测量，以及为命中测试与绘制提供行布局。普通标签、按钮、段落不需要直接调用 `TextSystem`；只有在需要 glyph 级放置、绘制或命中测试时，才在 `prepaint`/`paint` 中自行 shape。

- 布局与绘制必须使用同一份输入：字体、features、字号、文本与 `force_width` 一致；父级 `.text_size(...)` 不会悄悄改变显式调用 `shape_line` 的字号。
- 索引是 UTF-8 字节偏移；光标与点击换算使用同一份 line layout 的 `x_for_index` / `closest_index_for_x`，并保证落在合法边界。行原点只加/减一次。
- `width()` 不是 ink bounds，`font_size` 不等于整行行高；为字形外伸预留空间，分配裁剪高度使用行度量加所选行高。
- 字体在首次布局后才注册会改变换行；尽量首帧前注册，之后追加字体要 `cx.refresh_windows()` 并重新测量。缓存需把字体、文本、宽度、rem 与相关样式纳入失效键。

## 动画与 Motion

| 层级 | 适用 | 状态与策略 |
| --- | --- | --- |
| GPUI `Animation` / `AnimationExt` | 元素挂载期间的入场、脉冲或固定序列 | GPUI 在包装元素的 `ElementId` 下保留播放状态；时长、缓动与视觉属性由调用方定 |
| GPUI Base Motion | 目标在动画中变化、退出前保留挂载、关键帧、顺序步骤、测量揭示 | Base 在稳定 key 下保留通道，并在活动期间通过 `Window` 请求帧 |
| GPUI Component motion | 跟随主题的样式化控件 | `cx.theme().motion_tokens()` 提供语义时长、缓动、弹簧与距离 |

- 选择最小合适原语：时长目标用 `transition`；空间目标变化用 `spring`；作者定义序列用 `Keyframes`/`Timing`/`animate_keyframes`；退出前保留内容用 `Presence`；顺序步骤用 `Sequence`；列表错峰用 `Stagger`；未知高度展开用 `MotionReveal`（只按外部传入进度裁剪，不自行采样）。
- 关键帧偏移必须从 0 开始、到 1 结束且单调；不可插值的值用 `Discrete`。`Sequence` 每步从前一步绝对结束时间开始，按 ID 只播放一次，不自动反向。
- 同一 ID 的元素状态只在该元素持续渲染期间存在；虚拟列表行滚出再滚回会丢失 keyed 状态。需要跨卸载的过渡时把 `TransitionState` 与数据放一起，用 `sample(target, policy, window, cx)` 渲染时采样。
- 不要用弹簧追逐指针直接操控的值：直接操作期间调用 `with_travel(false)`，释放后恢复 travel。
- 减少动态效果：`App::reduce_motion()` 下 GPUI 的 one-shot 渲染到终态，重复动画渲染到初始态且不请求帧；Base Motion 同样遵守减少动态效果。不要只靠动画传达状态，加载提示需保留静态文字或线索。
- 只在动画仍需下一帧采样时请求帧；不要让未变化的界面持续请求动画帧。

## SharedString

`SharedString` 是不可变、克隆廉价的 UI 文本，适合跨帧保留或被多个所有者共享的文字：组件标签、标题、占位符以及反序列化后的 API 文本。`String` 仍用于可变编辑缓冲或正在拼接格式的文本，最终再转换。

| 场景 | 做法 |
| --- | --- |
| 固定字面量且需要拥有所有权 | `SharedString::new_static("Ready")`，引用静态字面量，不分配堆 |
| 临时 `&str` 要被 UI 保留 | `SharedString::from(text)` |
| 完成的 `String` 交给 UI | `let label: SharedString = text.into();`（长文本可能复制进共享存储） |
| 多个所有者共享 | `title.clone()`；长堆文本只更新引用计数，短文本内联复制 |
| 只读本次调用 | 传 `&str` 或 `title.as_str()`，不增加所有者 |
| 修改文本 | 用 `String` 构建完成后再转换；`SharedString` 不可原地编辑 |

- 接到 `Label::new(title)` 等消费参数的方法后值被移动；视图还要用就先 clone。
- 回调必须 `'static`，不能捕获 `title.as_str()` 的借用；把 `SharedString` clone 进闭包，在闭包内再取 `as_str()`。
- API/JSON 响应若被 UI 长期保留，可把字段直接定义为 `SharedString`；需要格式化标题时另建展示字段，不要改写传输响应。
- `SharedString` 只避免重复复制完整文本，不承诺零成本：内联值仍复制小字节，`format!(...).into()` 仍会构造新文本。热路径仍应测量并配合虚拟化与必要缓存。
