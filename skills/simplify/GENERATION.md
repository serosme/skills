# Generation Info

- **Source:** <https://github.com/antfu/skills/tree/cc6da2c38a4cd58ffd904f5841408b164b3f1436/skills/antfu-simplify>

## Local Changes

| Upstream place        | Change                                                           | Why                |
| --------------------- | ---------------------------------------------------------------- | ------------------ |
| `name`                | `antfu-simplify` → `simplify`                                    | 去掉 `antfu` 前缀  |
| `description`         | 改为只针对未提交工作区                                           | 不涉及 PR          |
| frontmatter           | 新增 `disable-model-invocation: true`                            | 仅手动调用         |
| Intro                 | "(PR branch or working tree)" → "(the uncommitted working tree)" | 作用域只有工作区   |
| Step 1 `Get the diff` | 只取 `git diff HEAD`，并包含未跟踪新增文件                       | 没有 PR 基线       |
| Step 4 `Apply`        | 改为 `Confirm, then apply`：先列批次并征得同意，再改代码         | 删除批次需用户确认 |
