# 台账：GENERATION.md

## 什么时候有

- 有上游就有台账；没有上游不建（无台账 = 本地自写）。
- 台账是唯一溯源处：`SKILL.md` frontmatter 不重复写出处，也不为标版本加 `version`。

## 格式

```markdown
# Generation Info

- **Source:** <https://github.com/{owner}/{repo}/tree/{sha}/{path}>
```

- `Source` 的链接用尖括号包起来：仓库、路径、版本三件事写在一个字符串里，不会互相漂。模板里的 `{...}` 是占位符。
- `{path}`：集成型指向技能目录（目录里可能还有附件与脚本）；提炼型指向取材的文档目录，跨目录取材时指向仓库根（写成 `tree/{sha}`，不带子路径）。
- 上游不是仓库（gist、裸 URL、本地目录）时，`Source` 写 `<原始地址>` 并注 `(fetched YYYY-MM-DD)`。

两种模式共用 `## Local Changes`，正文形态不同。

集成型接一张逐处差异表：

```markdown
## Local Changes

| Upstream place        | Change | Why               |
| --------------------- | ------ | ----------------- |
| Step 10 `Open the PR` | 删除   | 本地使用，不开 PR |
```

- `Upstream place` 用标题或步骤号，绝不用行号——上游一改行号就错。
- 表里每一行都要能对上真实差异；对不上的行删掉，漏记的补上。

提炼型没有逐处差异，但仍用 `## Local Changes`，正文换成 bullet 列表：

```markdown
## Local Changes

- 一条一行；每条一个本地决策；没有就整节删掉。
```
