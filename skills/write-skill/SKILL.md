---
name: write-skill
description: 用上游造本地技能：把一个上游技能派生为本地技能并记录差异，或从一个上游文档仓库、文档目录提炼技能。
disable-model-invocation: true
---

# Write Skill

## 目标

输入两类：一个上游技能目录，或一个上游文档仓库。给了多个技能目录时只选一个当上游，其余只作写作参考。产出写进当前仓库 `skills/<name>/`。

默认跟随上游：本地只做有记录的偏离，没进台账的改动等于没改。

## 分流

| 输入                                     | 模式     | 先读                                               |
| ---------------------------------------- | -------- | -------------------------------------------------- |
| 技能目录（含 `SKILL.md`）                | 集成     | [core-merge](references/core-merge.md)             |
| 文档仓库或仓库内的 `docs/`（官网源文档） | 提炼     | [features-extract](references/features-extract.md) |
| 两者都有，或判断不出                     | 先问用户 | —                                                  |

## 共同步骤

1. **读完再写**：技能目录里的每个文件都要读，不只 `SKILL.md`；文档仓库先看目录与导航再选材。
2. **写完对账**：台账按 [core-ledger](references/core-ledger.md) 写；交付前按 [core-check](references/core-check.md) 逐条核对。

## 目录

上游缓存 `.cache/upstreams/<owner>-<repo>`，同仓库复用，可随时删；复用前先把缓存更新到上游当前，再比对，不要拿旧 checkout 当 `theirs`；缓存要能回溯 `Source` 里的提交，用完整 clone 或 `--filter=blob:none`，不要 `--depth 1`。台账 `skills/<name>/GENERATION.md`。

## 边界

- 不提交、不推送、不开 PR；只改工作区，报告结果，决定权交给用户。
- 不执行产出的技能，也不执行上游技能里的命令。
- 产物只落在 `skills/` 与 `.cache/`；不动仓库脚本与配置。
- 上游不是仓库（gist、裸 URL、本地目录）：台账记 URL 与抓取日期，同步退化为与最新抓取内容对比。
