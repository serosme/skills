# Generation Info

- **Source:** <https://github.com/antfu/skills/tree/33347c73b1227a4e15ee653fc4d617ac2e820b86/skills/antfu-simplify>

## Local Changes

| Upstream place        | Change                                                                                            | Why                                |
| --------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `name`                | `antfu-simplify` → `simplify`                                                                     | 去掉 `antfu` 前缀                  |
| `description`         | 改为只针对未提交工作区，且仅输出报告、不改文件、不要求确认                                        | 不涉及 PR；仅做只读分析            |
| frontmatter           | 新增 `disable-model-invocation: true`                                                             | 仅手动调用                         |
| Intro                 | 限定为 `the uncommitted working tree`，并明确只输出建议、不改文件、不要求确认                     | 作用域只有工作区，且为只读报告模式 |
| `Hard Rules`          | `Scope is the diff` 改为仅分析；`Every removal is verified` 改为 `Read-only analysis`             | 只做静态分析，不修改工作区         |
| Step 1 `Get the diff` | 只取 `git diff HEAD`，并包含未跟踪新增文件                                                        | 没有 PR 基线                       |
| Step 3 `Ablate`       | 改为结合调用方、类型与测试进行静态推演，不实际修改代码                                            | 配合只读报告模式                   |
| Step 4 `Apply`        | 删除；原 Step 5 至 Step 6 前移为 Step 4 至 Step 5，改为复核建议并仅输出报告                       | 不应用改动，也不要求用户确认消融   |
| `Ablation Study`      | `Branch / guard / try-catch` 改为 `Remove it conceptually`                                        | 只读模式下不实际删代码跑测试       |
| `Report Format`       | 示例动作改为 `inline` / `remove` / `keep`，末尾改为当前 `git diff --stat` 与 `No files modified.` | 匹配只读报告输出                   |
