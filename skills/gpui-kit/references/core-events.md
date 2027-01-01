---
name: gpui-kit-core-events
description: GPUI Kit 交互与命令：Action、KeyBinding、键位上下文、Focus、事件传播、ElementId 与稳定身份。
---

# 交互、命令与身份

## Action

- 单元命令：`actions!(editor, [SaveDocument, MoveSelectionUp]);`，生成的稳定名称为 `editor::SaveDocument`；重复注册会在应用创建时 panic。
- 数据命令：为 Action 结构体 derive `Action`（还需 `Clone + PartialEq`）；若需从具名 JSON 键位构造，再 derive `Deserialize` 与 `JsonSchema`。`#[action(namespace = story, no_json)]` 保留类型化分发但禁止从 JSON 构造。载荷是命令输入，不存长期 UI 状态。
- 处理器：在拥有命令的焦点区域挂 `.key_context("...")` 与 `.on_action(cx.listener(...))`；上下文、焦点句柄与处理器应属于同一区域或拥有该命令的祖先。
- 分发路径：Action 沿焦点路径传播。**捕获阶段**从根向目标：全局捕获监听器，再匹配的 `.capture_action(...)`；**冒泡阶段**从目标向根匹配 `.on_action(...)`，最后到全局 `cx.on_action(...)`。
- 冒泡处理器默认消费并停止传播；需要让祖先或全局回退处理时调用 `cx.propagate()`。捕获阶段默认继续传播；仅观察不消费时不要停。返回早而不调用 `cx.propagate()` 仍算消费。
- 分发入口：

| 调用 | 目标 | 语义 |
| --- | --- | --- |
| `window.dispatch_action(Box::new(action), cx)` | 调用时窗口的当前焦点 | 延迟到当前效果周期后分发，适合菜单/按钮命令 |
| `focus_handle.dispatch_action(&action, window, cx)` | 当前帧渲染该句柄的元素 | 立即分发；没有已渲染句柄则不分发；不要在被更新 Entity 的更新中调用 |
| `cx.dispatch_action(&action)` | 活动窗口或全局处理器 | 应用级命令 |

- 引用句柄的 `dispatch_action` 是即时的：如果按钮回调已经通过 `cx.listener` 更新当前 View，再调用句柄分发会二次更新同一 Entity 并 panic；此时用普通闭包捕获句柄，或改用 `window.dispatch_action` 延迟分发。

## KeyBinding

`KeyBinding::new(keys, action, context)` 接收 `&'static str` 按键串、Action 值与可选上下文谓词；初始化时调用 `cx.bind_keys([...])`。`None` 上下文全应用可用，`Some("Editor")` 要求焦点路径上存在 `Editor` 上下文。

```rust
KeyBinding::new(
    if cx.platform_info().is_mac() { "cmd-s" } else { "ctrl-s" },
    SaveDocument,
    Some("Editor"),
);
KeyBinding::new("cmd-k left", Jump, Some("Editor"));
```

- 按键串：修饰键与键名用 `-` 连接；连续按键用空格组成 chord。`secondary-s` 在 macOS 是 Command+S，在 Linux/Windows 是 Control+S；`ctrl-enter`、`alt-f4`、`shift-tab` 是显式修饰；`cmd`/`super`/`win` 都指平台修饰键（Windows 上是 Win 键，不是 Ctrl）；`up`、`escape`、`space`、`backspace` 是命名键。
- `KeyBinding::new` 只接受显式修饰键（不解析 `secondary`），且键位串或谓词解析失败会 **panic**。动态或用户按键串用 `KeyBinding::load(..., cx)`，单键解析用 `Keystroke::parse_with_os(keys, cx.platform_info().os)`。用户键位必须先验证，不要直接传给会 panic 的 `new`。
- 上下文：元素端是事实声明 `.key_context("Editor mode=normal")`；绑定端是谓词 `Some("Editor && mode == normal")`。只有位于**当前焦点路径**上的上下文参与匹配。
- 优先级：多个绑定可能同时匹配，GPUI 按候选 Action 逐个沿焦点路径分发，直到某个处理器消费；更深/更具体的上下文、后注册绑定、chord 前缀都会影响结果。不要用常见文本输入键作为 chord 前缀。
- 先绑定再构建菜单：`cx.set_menus` 在调用时读取键位表并把快捷键固化进原生菜单；键位表变化后需重新调用 `cx.set_menus`，菜单与显示的快捷键才同步。
- `cx.clear_key_bindings()` 会清空整个应用键位表，包括组件默认绑定；重载用户键位后必须重新执行组件初始化并重建所有必要绑定。
- 菜单、工具栏、下拉与上下文菜单项应关联同一个 Action，共享同一份标签、图标、快捷键与启用条件，避免各入口行为漂移。
- 诊断顺序：修饰键是否符合平台 → 焦点句柄是否存在且渲染元素调用 `track_focus` → 路径上是否有匹配 `key_context` → 是否有更深处理器提前消费或未 `propagate` → 菜单是否在键位之后重建。

## Focus

四个操作彼此独立：

| 操作 | 作用 | 不做什么 |
| --- | --- | --- |
| `cx.focus_handle()` | 创建稳定焦点目标 | 不注册渲染元素、不移动焦点；默认 `tab_stop` 为 `false` |
| `.track_focus(&handle)` | 把句柄挂到渲染中的交互元素 | 不移动焦点、不自动加入 Tab 顺序 |
| `handle.focus(window, cx)` / `window.focus(&handle, cx)` | 设为窗口当前焦点 | 不创建节点或键盘处理器 |
| `cx.focus_handle().tab_stop(true)` | 让已跟踪句柄参与 Tab 导航 | 不立即聚焦 |

- 句柄默认不是 Tab 停靠点：要成为 Tab 停靠点，创建时写 `.tab_stop(true)`（或 `.tab_index(n)`）；元素自身 `tab_index`/`tab_stop` 设置不会作用于传给 `track_focus` 的句柄。无状态组件可在渲染时用 `window.use_keyed_state` 保存焦点句柄（`Button` 的做法）。
- 在拥有键盘交互的 Entity 中保存 `FocusHandle`；注册键位上下文与 `on_action` 到同一聚焦区域；不要每次渲染创建新句柄。
- 焦点事件用 `cx.on_focus`、`cx.on_blur`、`cx.on_focus_in`、`cx.on_focus_out` 等注册并保存订阅，不要在 `render` 里反复注册；只在渲染时读取 `is_focused` 时可不需要订阅。
- 浮层：打开前保存 `window.focused(cx)`；渲染后把焦点移到内部一个可预测的可用控件；关闭时移除浮层并把焦点恢复到仍然存在的已渲染目标；若原目标消失，选当前回退目标。不要依赖焦点陷阱自动完成进入/恢复。
- 焦点陷阱：在交互容器上 `.focus_trap(id, &container_handle)`；`id` 必须稳定，容器必须通过 Base `Root` 渲染且包含可用的子 Tab 停靠点。模态面必须捕获焦点并在关闭时恢复之前的有效目标，嵌套浮层从最上层开始关闭。
- 不要在 `render` 中无条件请求焦点；焦点需要 UI 变化或焦点移动时，用 `defer`/`defer_in` 在本次更新结束后处理。
- 当聚焦元素停止渲染时，键盘分发会退回根；应把焦点转移到仍渲染的控件，或用 `cx.on_focus_lost` 恢复。

## Event 与指针/键盘传播

- Action 向内表达意图，Event 向外报告已发生的事实（`InputEvent::Change`、`Saved`、`Dismissed` 等）。仅指针手势且没有其他命令入口时用回调，不必为每次移动或悬停发明 Action/Event。
- `cx.emit` 只到该 Entity 的订阅者；改变焦点或 Key Context 不影响订阅关系。
- 指针与键盘事件分捕获与冒泡阶段；`cx.stop_propagation()` 停止当前分发中后续监听器（鼠标冒泡中阻止更后方表面，键盘冒泡中阻止祖先；捕获阶段还会阻止剩余捕获与冒泡）。`window.prevent_default()` 只标记当前输入事件的默认行为被阻止（例如子控件处理 mouse down 但阻止父级获取焦点）。不要无差别停止传播，会破坏菜单、选择、拖动与窗口级命令。
- 处理器没收到事件时检查：阶段、焦点路径、内容裁剪、命中框与 z 顺序；被更高表面遮住或命中不同焦点路径时，代码注册正确也不会触发。

## ElementId 与稳定身份

- `ElementId` 同时是行为与状态键：用于元素本地状态、焦点、测量、动画、滚动与持久化标识。只有在元素或附加行为需要身份时才加 ID。
- 重复行、标签、树节点与控件必须使用稳定领域 ID，例如 `Button::new(("delete-project", project.id))`；并给子控件 ID 加所属对象前缀。不要用翻译后的标签、可变数组下标或每次渲染新生成的随机值。
- GPUI 用带 ID 的祖先路径组成 `GlobalElementId`；只有带键祖先增加路径段。未加键的包装层不能区分重复控件，兄弟路径冲突时会共享或重置状态。
- 更改元素 ID 或祖先键即更改身份：相关元素状态重置；元素从渲染中消失也会结束其连续帧状态生命周期，之后重建会重新初始化。不要用随机 ID“修复”冲突，那会把状态共享换成状态丢失。
- `window.use_state(cx, init)` 以调用点代码位置作为局部键；只有完整路径唯一时才安全。重复调用共享同一键控祖先路径时，用带稳定条目键的 `use_keyed_state` 或在每个条目外加键命名空间。
- `ElementId` 不会保留 View 的 `Entity<T>`；Entity 生命周期由强句柄所有者控制。跨窗口也不能依赖 `GlobalElementId` 传状态。
- View 缓存依赖实体与元素路径匹配；缓存命中只重放该子树的元素状态访问，不要把 `.id(...)` 当作一般渲染缓存。
