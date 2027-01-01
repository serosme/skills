---
name: gpui-kit-core-state
description: GPUI Kit 状态与生命周期：Entity、Context、Render 与 RenderOnce、通知与事件、Global、Task、异步、视图缓存。
---

# 状态与生命周期

## 上下文边界

| 类型 | 作用域 | 主要能力 |
| --- | --- | --- |
| `Window` | 当前系统窗口 | 焦点、输入、窗口几何、绘制、Action 分发 |
| `Context<T>` | 当前正在更新或渲染的 `Entity<T>` | 当前 Entity 的 `notify`、订阅、事件、Entity 任务；解引用为 `App` |
| `App` | 整个应用 | `Global`、创建 Entity、打开窗口、应用级 Action 与任务 |
| `AsyncApp` | 跨 `await` 的前台句柄 | 重新进入 `App` 执行短更新 |
| `AsyncWindowContext` | 绑定一个窗口的异步句柄 | `update_in` 同时恢复 Entity 与 Window |

- `Render::render(&mut self, window, cx)` 同时拿到窗口与当前 Entity 上下文；`RenderOnce::render(self, window, cx)` 第二个参数是 `&mut App`。
- 持久 UI 状态属于 Entity；窗口交互属于 `Window`；应用级设置/服务才用 `Global`。
- 不要保存 `&mut Window`、`&mut App` 或 `&mut Context<T>` 到视图或任务中。保存类型化句柄：`Entity`、`WeakEntity`、`FocusHandle`、滚动句柄或领域 ID。
- 约定所有上下文参数都命名为 `cx`，窗口参数命名为 `window`。

## Entity

创建与访问：

```rust
let chat: Entity<Chat> = cx.new(|cx| Chat { messages: Vec::new() });

let count = chat.read(cx).messages.len();
chat.update(cx, |chat, cx| {
    chat.messages.push("Hello".into());
    cx.notify();
});
```

- 克隆 `Entity<T>` 只复制句柄，不复制 `T`；句柄是强引用，最后一个强句柄释放后 `WeakEntity::upgrade()` 失败。
- `read` 需要 `&App`，返回借用；`read_with` 接受任意 `AppContext`。借用期间不要保留 `&T` 跨过更新或 `await`，先提取拥有所有权的值。
- `update` 闭包拿到 `&mut T` 与该 Entity 自己的 `Context<T>`；`notify`、`emit`、listener 都用这个内部 `cx`。
- **禁止重入**：同一个 Entity 正在 `render` 或 `update` 时，不能再次 `read`/`update` 它，否则 panic。更新另一个 Entity 可能可行，但回调或观察者绕回第一个 Entity 会间接重入。需要延迟工作时用 `defer`，或先完成当前更新。
- `T` 不必实现 `Render`：数据模型 Entity 可被多个视图读取与观察；当 `T: Render` 时该 Entity 可直接作为子 View 放进元素树。
- 弱引用：`entity.downgrade()` 或 `cx.weak_entity()`；`WeakEntity::upgrade()` 返回 `Option`，`update`/`update_in` 返回 `Result`。父拥有子时，子回指父必须用 `WeakEntity`，否则形成强引用环。
- `cx.observe`、`cx.subscribe`、`cx.listener` 内部使用弱订阅者/视图句柄；但回调额外 `move` 捕获强 Entity 仍可形成环。`cx.processor` 捕获强视图句柄，不要把它存回同一个 View。
- 释放：最后一个强句柄释放后 GPUI 在效果周期中执行释放回调并析构，不要假设 `drop(handle)` 同步完成。`cx.on_release`、`cx.observe_release` 可在释放时执行逻辑，返回的订阅需按需保存。

## Render 与 RenderOnce

| 选择 | 签名 | 适合 |
| --- | --- | --- |
| `Render` | `fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement` | 持有变化状态、集合、订阅、焦点、任务、子 Entity 的长期 View |
| `RenderOnce` | `fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement` | 由调用方传入当前 props 与回调的轻量可复用组件值 |

- `RenderOnce` 值被消费一次，父级再次渲染时重新构造；这不表示每个显示帧都运行 `render`，GPUI 可复用快照与缓存。
- `RenderOnce` 要能直接传给 `.child(...)`，必须同时 `#[derive(IntoElement)]`；仅实现 `RenderOnce` 只提供 `View` 行为。derive 不会自动实现 `Styled`、`ParentElement` 或无障碍语义，需要显式实现。
- `RenderOnce::render` 没有 `Context<Self>`：不能 `cx.listener`、不能为自己保存订阅或任务、不能 `cx.notify()`。需要回调时由持有 Entity 的外层 View 用 `cx.listener` 构造并传入，或调用方传入 `Entity` 句柄。
- 状态属于外部拥有者：需要可变状态、订阅、后台任务时改用 `Entity<T>` + `Render`。`Input` 是值型视觉组件，真正的文本、选区、焦点与历史都在 `Entity<InputState>` 中。
- 组件 builder 通常 `mut self -> Self`；`'static` 回调不能借用局部变量，需要 `SharedString`、`AnyElement` 或克隆的 `Entity` 句柄。
- 小条件调整用 `.when(...)`、`.when_some(...)`；结构差异大时用普通 `if`/`match`。修改 `self` 的逻辑放在具名方法或事件处理器，不放在 `render`。

## 通知、事件与订阅

- `cx.notify()` 表示当前 Entity 变了，使正在显示它的窗口失效并通知观察者；它不立即同步调用 `render`。只改字段不 `notify` 不会刷新。
- `cx.emit(event)` 向订阅者发送事件载荷；`notify` 不发送事件，`emit` 也不让渲染失效。需要同时刷新和传语义时两者都调用。
- `cx.observe(&other, |this, other, cx| ...)` 在 `other.notify()` 时运行；`cx.subscribe(&other, |this, other, event: &E, cx| ...)` 在 `other` 发出对应 `EventEmitter<E>` 事件时运行。`observe_in`/`subscribe_in` 额外提供 `&mut Window`。
- 订阅返回 `Subscription`，必须存到订阅方 Entity 的字段（如 `_subscriptions: Vec<Subscription>`）。局部变量在作用域结束即取消；丢弃订阅方字段会取消回调；`Subscription::detach()` 让回调持续到被订阅 Entity 消失，长期发射者上反复 detach 会累积回调。
- 发布事件：为目标 Entity 类型实现 `EventEmitter<MyEvent>`，再在它的 `Context` 中 `cx.emit(MyEvent)`。
- 事件只到达源 Entity 的订阅者，不随焦点路由；命令分发用 Action，不要用 Event 代替全局命令总线。
- 观察/订阅回调在效果周期中执行，不要依赖它在 `update` 闭包内同步运行。

## Global

`Global` 是空标记 trait，按具体 Rust 类型为 `App` 存一个槽位；它不创建事件流，也不自动使读取它的视图重绘。

```rust
struct AppSettings { notifications_enabled: bool }
impl Global for AppSettings {}

cx.set_global(AppSettings { notifications_enabled: true });
```

| API | 行为 |
| --- | --- |
| `has_global::<T>()` / `try_global::<T>()` / `global::<T>()` | 检查、可选读取、读取；`global` 缺失会 panic |
| `set_global(value)` | 安装或整体替换，并通知全局观察者 |
| `global_mut::<T>()` / `update_global::<T, _>(\|v, cx\| ...)` | 修改已安装值并通知观察者 |
| `default_global::<T>()` / `update_default_global` | 需要 `T: Default`，缺失时先安装默认值 |
| `remove_global::<T>()` | 移除并通知；之后读取需用 `try_global` |

- 在启动时初始化 Global，再让视图读取。`set_global` 替换整个值，不合并字段。
- 写入 API 即使值未变也会安排通知；需要避免多余工作时先用 `global::<T>()` 比较。
- 全局观察者通过 `cx.observe_global::<T>(...)` 或 `observe_global_in` 注册，回调中通常调用 `cx.notify()`；订阅要保存。`set_global`/`update_global` 不会自动刷新所有读过该 Global 的 View。
- 通过 `Arc`、锁或原子类型内部修改 Global 不会触发 GPUI 观察者；需要显式通知或改用 Entity。
- GPUI Kit 的 `Theme` 是全局状态：用 `Theme::update(cx, |theme| ...)` / `Theme::change(...)` 修改，不要直接 `Theme::global_mut(cx)`，后者不会同步 Base 投影与刷新窗口。

## 延迟与帧回调

- `App::defer`：在当前效果周期结束后运行应用级闭包；`window.defer(cx, ...)` 提供窗口；`cx.defer_in(window, ...)` 把当前 View、窗口与 `Context<Self>` 交回闭包。适合关闭浮层后的焦点恢复、UI 树变化后的后续更新。
- deferred 闭包中的 `this` 已经是 `&mut Self`，不要再对同一个 Entity 调 `update`。
- `window.on_next_frame(cb)` 只排下一次平台帧回调，不标脏窗口；`window.request_animation_frame()` 在下一次 tick 通知当前视图，必须在有当前视图的渲染路径中调用，并且只在动画仍需采样时调用；`window.refresh()` 标脏整个窗口，用于没有 Entity 通知的窗口级变化。
- `defer` 不能作为可靠任务队列：窗口关闭或 View 释放后回调不会运行。

## 任务与异步

| 启动方式 | 运行位置 | 回调参数 | 用途 |
| --- | --- | --- | --- |
| `cx.spawn(...)`（`Context<T>`） | 前台 | `WeakEntity<T>`, `&mut AsyncApp` | 等待 I/O、计时，然后更新 Entity |
| `cx.spawn_in(window, ...)` | 前台 | `WeakEntity<T>`, `&mut AsyncWindowContext` | 完成后需要同一窗口（焦点、提示等） |
| `App::spawn(...)` | 前台 | `&mut AsyncApp` | 无当前 Entity 的应用级工作 |
| `cx.background_spawn(...)` | 后台执行器 | 无 GPUI 上下文 | 重计算、解析，返回拥有所有权的 `Send` 数据 |

- `Task` 的所有权即生命周期：丢弃句柄取消未完成工作；存入拥有者字段随 View 释放而取消；`Option<Task<_>>` 赋新值会取消旧任务；`.detach()` 让一次性任务独立完成并放弃取消能力。
- 取消是协作式的：丢弃任务只阻止继续轮询，无法撤回已发生的副作用或打断阻塞调用。结果可能晚于新请求时，用请求 ID 或修订号丢弃过期结果。
- 在具名方法、事件处理器或生命周期钩子中启动任务，不要无条件在 `render` 中启动；`await` 前提取所需数据，不跨 `await` 持有 `&T`、`&mut Window` 或 `&mut App`。
- `this.update(cx, ...)` 与 `this.update_in(cx, ...)` 在 View/Window 已释放时返回错误，按 `Result` 处理；`Context::spawn_in` 返回的任务完成后用 `update_in` 同时恢复窗口与 Entity。
- 后台任务不能直接改 Entity；先 `background_spawn`，再回到前台 `update`。
- 用显式状态表示异步过程：空闲、加载中、已加载、失败；刷新时保留可用旧数据，防止重复提交，错误展示在 UI 中而不是只写日志。

## 视图缓存与复用边界

| 机制 | 复用/避免的工作 | 生命周期与所有者 |
| --- | --- | --- |
| `Entity::cached(style)` / `AnyView::cached(style)` | 干净子视图的 `render`、子布局/prepaint/paint | GPUI 窗口缓存，按 Entity 与元素路径键控 |
| `Window::use_keyed_state` | 重建元素时保留小状态/计算结果 | 窗口元素状态，按稳定 `ElementId` |
| 模型自管缓存 | 派生值、测量结果、绘制资源 | 拥有它的 `Entity<T>`，应用定义失效方式 |
| `VirtualList` | 不构建屏幕外行 | 可见范围；滚动位置由滚动句柄保存 |

- 只有长期 View 可缓存；`RenderOnce` 值与任意 `ViewElement` 没有 Entity 通知契约，不能使用 `cached`。
- 缓存命中要求子 Entity 干净，且边界 bounds、内容裁剪与继承的文本样式与录制帧一致；尺寸、裁剪或身份变化会未命中。子 Entity 或后代 `notify` 会使缓存边界失效。
- 有辅助技术连接时禁用缓存：命中时 GPUI 可能重放绘制而不重建无障碍节点，屏幕阅读器会找不到控件。Dock 面板也做同样保护。
- 缓存不能替代实体状态、元素状态或虚拟化；添加前确认真正昂贵的子树且通知路径完整，移动边界、缩放、改变继承样式与开启读屏器都要验证。
