# mise

仅检查全局配置中的工具。更新时下载。

## 检查更新

执行 `mise outdated --global --json` 检查更新。
遵守配置中的版本范围，不使用 `--bump`，不修改项目配置或依赖。

## 更新与验证

用 `mise upgrade --global <tool> --no-prune` 更新指定工具，
通过 `mise ls --global` 核对实际版本。

## 清理

先执行 `mise prune --tools <tool> --dry-run`，核对该工具的待删除版本和路径。
mise 只能识别已跟踪的配置和工具入口。若预览失败、涉及其他工具或目标版本，
或已知有未跟踪的项目仍需这些版本，跳过清理并说明原因。

仅当预览列出的都是该工具不再使用的旧版本时，执行 `mise prune --tools <tool> --yes`。
这可能同时移除这些版本的专属缓存。没有候选版本时无需执行。
不省略工具名，不使用 `--system`，不清理配置记录或共享缓存。
