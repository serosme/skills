---
name: fork-skill
description: 从上游技能派生本地技能，只改不适配的部分，并保持与上游可合并。在 GENERATION.md 记录上游提交与每处刻意的改动，使上游更新后能重新同步而不把已删除的内容带回来。当需要 fork、改写、借鉴、vendor 或重新同步别人的技能时使用。
metadata:
  version: "2026.11.28"
---

# 改写上游技能

**默认跟随上游。** 与已记录分歧不冲突的改动一律原样采纳；本地改只是叠在上面的补丁，绝不为了几行而保留整份旧文件。

两种模式、一套机制：**fork** 从固定提交创建本地技能，**sync** 把上游提交重放到本地改动之上。两者都是对 `ours`（本地文件）、`base`（记录 SHA 对应的上游内容）、`theirs`（当前上游）做行级三方合并。未改动的上游行必须逐字节保持原样，否则合并会退化成整文件冲突。

**判断不了就问。** 能机械判断的自行处理；其余情况说明清楚、给出选项，由用户决定。

## 目录布局

| 对象 | 位置 |
| --- | --- |
| 上游 clone（缓存） | `.cache/skill-forks/<owner>-<repo>` —— 同一仓库复用；宿主仓库已克隆到 `sources/` 时直接用那里 |
| 本地技能 | `<skills-dir>/<local-name>/` —— 名字可以与上游不同 |
| 溯源信息 | `<skills-dir>/<local-name>/GENERATION.md` |
| 临时快照 | `.cache/skill-forks/.tmp/` |

`<skills-dir>` 是当前仓库的技能目录（本仓库是 `skills/`），在仓库之外工作时是 agent 的个人技能目录。

## Fork

1. **固定上游。** 确定 owner/repo、上游技能目录路径（通常是 `skills/<name>/`）和提交：

   ```bash
   CLONE=.cache/skill-forks/<owner>-<repo>
   [ -d "$CLONE" ] || git clone --filter=blob:none https://github.com/<owner>/<repo> "$CLONE"
   git -C "$CLONE" fetch origin --tags
   git -C "$CLONE" remote set-head origin --auto
   BASE=$(git -C "$CLONE" rev-parse origin/HEAD)
   ```

   上游不是仓库时（gist、裸 URL、本地目录），复制文件并记录 URL 与抓取日期代替 SHA，此后同步退化为与最新抓取内容做 diff。技能目录不存在时，先列出仓库里实际有什么（`git -C "$CLONE" ls-tree -r --name-only "$BASE" -- skills/`）再问用户，不要猜。确认上游许可允许派生，并把出处写进 `metadata.source` 作为署名。
2. **全部读完** —— 技能目录里的每个文件，不只 `SKILL.md`。
3. **动笔前先列分歧。** 每处一行：位置（标题或步骤号）、改什么、为什么不适配。意图不清就问用户。
4. **复制后只改这几处。** 其余内容逐字节保持原样：只改表达该改动的最小行范围，相邻行不动；某一步需要不同行为就改写那一步，不要改写周边小节。
5. **frontmatter**：`name` 与本地目录一致，`version` 为当天，`metadata.source: Adapted from <upstream-url> @ <short-sha>`，SHA 就是 GENERATION.md 里的 `Git SHA`。
6. **写 `GENERATION.md`**，用下面的格式。
7. **验证。** 上游版本与本地每个文件做 diff，每个 hunk 都必须对应一行 `Local Changes`：

   ```bash
   mkdir -p .cache/skill-forks/.tmp
   git -C "$CLONE" show "$BASE":<upstream-path>/<file> > .cache/skill-forks/.tmp/base.md
   diff -u <(tr -d '\r' < .cache/skill-forks/.tmp/base.md) <(tr -d '\r' < <local-file>)
   ```

   没有输出表示该文件与上游逐字一致，这是正常的。意外的 hunk 要么是误改（撤销），要么是漏记的分歧（补一行），判断不了就问用户。
8. **登记。** 本仓库这类 `pnpm start cleanup` 会删掉不在 `meta.ts`（`sources` 或 `manual`）里的技能，把本地名字加进 `manual` —— 只加一行，不加任何上游映射。仓库没有这类脚本时跳过。
9. **报告**，用下面的格式。

## GENERATION.md

fork 出来的技能用下面的格式；由文档生成的技能继续用原有的 `Source` / `Git SHA` / `Generated` 字段。字段名与表头保持英文，与本仓库既有文件一致。

```markdown
# Generation Info

- **Upstream:** https://github.com/<owner>/<repo>/blob/<default-branch>/<upstream-path>
- **Upstream path:** `skills/<name>`
- **Git SHA:** `<base-sha>`
- **Forked:** 2026-11-28
- **Synced:** `<sha>`

## Local Changes

| Upstream place | Change | Why |
|---|---|---|
| Step 10 `Open the PR` | removed | local use, no PR |
| `## Peer dependencies` | removed | nothing is published |
```

- `Git SHA` 是合并基准，也是 `metadata.source` 里写的 SHA；`Synced` 是最后一次并入的提交，同步后与它相等。重新 fork 时两者一起前移，`Forked` 改为当天。
- `Upstream place` 用标题或步骤号，绝不用行号，这样上游改动后仍能对上。改分歧的同一次编辑里就更新表。
- frontmatter 的 `name`、`version`、`metadata.source` 是 fork 元数据，不占 `Local Changes` 行。
- 上游不是仓库时写 `Git SHA: n/a (fetched 2026-11-28)`，`Synced` 填同一日期。

## 同步

1. **读锚点**：从 `GENERATION.md` 取 `Upstream`、`Upstream path`、作为 base 的 `Git SHA`。没有 `GENERATION.md` 或里面没有 SHA 就没有基准：停下，问用户怎么处理。
2. **看上游改了什么**：

   ```bash
   git -C <clone> fetch origin --tags
   git -C <clone> remote set-head origin --auto
   git -C <clone> cat-file -e <base>^{commit}   # 计数前先确认 base 存在
   git -C <clone> rev-list --count <base>..origin/HEAD -- <upstream-path>
   git -C <clone> log --oneline <base>..origin/HEAD -- <upstream-path>
   git -C <clone> diff <base>..origin/HEAD -- <upstream-path>
   ```

   只有**成功执行**并返回 `0` 才算没改动：base 缺失时 `rev-list` 以非 0 退出且 stdout 为空，看起来和 `0` 一样，会误报"已是最新"。base 消失时（force push、历史被重写）可以试 `git -C <clone> fetch origin <base>` 把它取回，但**不要接管道**，直接读它的退出码（接 `head`、`grep` 拿到的是最后一个命令的退出码）。取不回就没有 diff 可看，停下问用户，并说明本轮变更集无法得知。

   路径在 `origin/HEAD` 里消失时，先查是不是被移动或改名，找新路径**不要带 pathspec**（pathspec 会把重命名拆成一次删除）：

   ```bash
   git -C <clone> log --oneline --name-status -M --diff-filter=DR <base>..origin/HEAD
   ```

   把结果和「目录消失或改名」这个判断一起告诉用户，由他决定。若他要跟随，更新 `Upstream` 与 `Upstream path`，用新路径重跑本步再继续。

3. **逐文件处理。** 只有上游改了的，取上游；只有本地有的，保留不动；两边都改了的，做合并。本地删掉的文件即使上游又改了也不恢复——`Local Changes` 里记着那次删除。**其余情况一律说明并问用户**，典型的有：上游删掉了本地改过的文件、双方各自新建了同名文件（没有 base）、技能目录整体消失或改名、上游把技能整个删了、上游改动了一个文件的一半以上。不要自行覆盖或删除。
4. **合并两边都改过的文件**：

   ```bash
   mkdir -p .cache/skill-forks/.tmp
   tr -d '\r' < <local-file> > .cache/skill-forks/.tmp/ours.md
   git -C <clone> show <base>:<path> > .cache/skill-forks/.tmp/base.md
   git -C <clone> show origin/HEAD:<path> > .cache/skill-forks/.tmp/theirs.md
   git merge-file -p --diff3 -L ours -L base -L theirs \
     .cache/skill-forks/.tmp/ours.md .cache/skill-forks/.tmp/base.md \
     .cache/skill-forks/.tmp/theirs.md > .cache/skill-forks/.tmp/merged.md
   ```

   退出码就是冲突数，非 0 是正常情况。`--diff3` 会把 base 一起放进冲突块。**合并前必须统一行尾**：`git show` 输出 LF，工作区文件可能是 CRLF（`core.autocrlf=true`），`git merge-file` 会把 `\r` 当成差异，导致整份文件塌成一个冲突。回写时恢复原文件的行尾。
5. **解冲突**：冲突只出现在你改过的地方，按当初的理由判断——理由仍成立就把同样的意图套到上游新文本上，理由已失效或冲突太碎就停下问用户。冲突块常常**比分歧更宽**（相邻行的改动会并进同一个 hunk），在块内用 `base` 对照 `theirs`，只保留你确实改过的那几行，绝不整块选一边。上游改动超过文件一半基本是重写：不要逐块硬解，告诉用户并重新 fork，逐行重放 `Local Changes`。
6. **汇总分歧之外的改动。** 第 2 步看到的改动里，任何不对应 `Local Changes` 行的部分——新增的小节、步骤、选项、文件，删掉的能力，改变的默认值——都是用户没看过的自动落地内容，逐条写进报告。只报告，不二次确认。
7. **更新记录**：`Git SHA`、`Synced`、`metadata.source` 里的 SHA（URL 变了也一起改）改为新提交，`version` 改为当天，把新产生的适配追加进 `Local Changes`，并删掉上游已经自己满足的行；改完回看一遍 `GENERATION.md`，上游的增删可能让已有说明过期。
8. **验证**：每个本地文件与 `theirs` 做 diff，只允许出现上游改动的行加上 `Local Changes` 行；文件与上游逐字一致时，它对应的行必须已清空；已删除小节的内容不得复现。同时检查保留的小节里是否还有指向上游已删锚点的链接，有就修掉并记一行——从此那是你自己的分歧。用第 7 步同样的 `diff` 而不是 `git diff`，后者对未跟踪文件什么都不显示。不要运行被 fork 技能自己的命令。

## 规则

- 不提交、不推送、不开 PR。只改工作区，报告结果，决定权交给用户。
- 绝不从上游新版本重建技能再凭记忆重放改动，那会丢掉合并基准。
- 绝不把 `Local Changes` 删掉的内容加回来，也绝不重排、重格式化未改动的上游内容——它就是合并基准。
- 不修改宿主项目的脚本或它在 `meta.ts` 里的映射；登记最多是在 `manual` 里加一个名字。

## 报告格式

Fork：

```md
已从 antfu/skills@0ecc25a fork `upgrade-deps`（skills/antfu-upgrade-deps）

| 上游位置 | 改动 | 原因 |
|---|---|---|
| Step 10 `Open the PR` | 删除 | 本地使用，不开 PR |
| `## Peer dependencies` | 删除 | 不发布任何包 |

验证：与 antfu/skills@0ecc25a 的差异只有上表这几行
```

同步：

```md
已同步 `upgrade-deps`：0ecc25a -> 7f2b91d，5 个上游提交

| 上游改动 | 处理 |
|---|---|
| Step 2 taze 配置项 | 原样取上游 |
| Step 10 围绕 PR 流程重写 | 保留本地只做到提交为止的版本 |

本地改动：3 条未变，0 条更新

本地分歧之外（自动落地）：
- 新增 `## Changelog sources`：去哪读破坏性变更，读不到就说出来而不猜。

验证：与 7f2b91d 的差异只有上游改动加上那 3 条台账行
```
