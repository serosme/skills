---
name: write-skill
description: 基于上游维护本地技能：从上游技能派生本地技能并记录差异，从上游文档仓库提炼技能，或批量检测与同步已有上游的技能。
disable-model-invocation: true
---

# Write Skill

## 目标

支持三类任务：基于单个上游技能目录派生本地技能、基于上游文档仓库提炼本地技能，以及检测或同步已有上游的本地技能（全部或指定）。提供多个同类技能目录时，仅选定一个作为上游，其余仅作参考。产出写入当前仓库 `skills/<name>/`。

默认与上游保持一致，所有本地修改均需记录在台账中。

## 分流

| 输入                                           | 模式     | 先读                                               |
| ---------------------------------------------- | -------- | -------------------------------------------------- |
| 技能目录（含 `SKILL.md`）                      | 集成     | [core-merge](references/core-merge.md)             |
| 文档仓库或仓库内的 `docs/`（官网源文档）       | 提炼     | [features-extract](references/features-extract.md) |
| 检测或同步已有上游的技能（含 `GENERATION.md`） | 更新     | [core-sync](references/core-sync.md)               |
| 两者兼有，或无法判断                           | 先问用户 | —                                                  |

## 共同步骤

1. **完整阅读**：阅读技能目录下的全部文件，不限于 `SKILL.md`；处理文档仓库时先查看目录与导航再选材。
2. **核对台账**：按 [core-ledger](references/core-ledger.md) 维护台账，交付前按 [core-check](references/core-check.md) 逐项核对。

## 目录

上游缓存位于 `.cache/upstreams/<owner>-<repo>`，同仓库复用，可随时删除。复用前先将缓存更新至上游最新提交再进行比对。缓存需保留 `Source` 指向的历史提交，使用完整 clone 或 `--filter=blob:none`，不要使用 `--depth 1`。台账位于 `skills/<name>/GENERATION.md`。

## 边界

- 不执行提交、推送或创建 PR；仅修改工作区并汇报结果，由用户决定后续操作。
- 不执行产出的技能，也不执行上游技能中的命令。
- 产出仅写入 `skills/` 与 `.cache/`，不修改仓库脚本与配置。
- 上游非 Git 仓库（gist、URL、本地目录）时，台账记录原始地址与抓取日期，同步时与最新抓取内容比对。
