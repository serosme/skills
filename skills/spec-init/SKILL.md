---
name: spec-init
description: 建 docs/ 目录骨架：specs/ 与 changes/archives/ 两个空目录（各带 .gitkeep）加一份空的 index.md，别的一概不做。docs/ 还不存在、或只缺其中几个目录时使用。仅由用户显式调用，模型不自动触发。
disable-model-invocation: true
---

# spec-init

## 目标

在**项目根**（就是 `docs/` 的上一层，不是技能目录）建出这一个结构，然后停：

```text
docs/
├── index.md
├── specs/
│   └── .gitkeep
└── changes/
    └── archives/
        └── .gitkeep
```

`.gitkeep` 只是为了让空目录能进 git。

## 前置

- 在**项目根**执行（`docs/` 的上一层），不是技能目录。
- `docs/` 不存在，或存在但缺目录，两种情况都按「只补缺的」处理。

## 执行步骤

1. 建 `docs/specs/` 与 `docs/changes/archives/`，各放一个空 `.gitkeep`。
2. 复制 `assets/index.md` 为 `docs/index.md`（相对本技能目录）。
3. 跑下面的自检，输出结果后停止。

## 约束

- 不建 `docs/specs/*.md`：能力 spec 只在归档时创建。
- 不建 `docs/changes/c*`，不分配编号。
- 不建 `AGENTS.md`，不复制 `skills/`，不装依赖，不跑任何脚本。
- 不写内容：`index.md` 两张表保持空表，`specs/` 保持空。
- 不提问。
- 已存在的文件一律跳过：不覆盖、不移动、不删除。
- **做完就停**，不要自己去建 spec 或 change。
- **不提示、不代跑下一步**（写 spec / 写 design / 对账 / 归档）：下一步做什么由人决定，你只交付这一步的结果。

## 输出与验收

输出建了什么、跳过了什么，然后停。四条同时满足才算完成（任意 shell，用等价命令）：

1. `docs/specs/` 下只有 `.gitkeep`；
2. `docs/changes/` 下只有 `archives`；
3. `docs/changes/archives/` 下只有 `.gitkeep`；
4. `docs/index.md` 存在，且两张表都只有表头与分隔行、没有数据行。

## 示例

正常用法：空仓库根执行 → 产出 3 个文件（`docs/index.md` 与两个 `.gitkeep`）、4 个目录（`docs`、`specs`、`changes`、`archives`），`docs/specs/` 里没有任何 `s*.md`。

反面用法：不要顺手建一个空的 `s1.md` 占位，那样归档时会以为这个能力已经存在。
