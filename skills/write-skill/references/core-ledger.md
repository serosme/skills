# 台账：GENERATION.md

## 适用规则

- 存在上游时必须维护台账；无上游时不建台账（无台账表示本地自写）。
- 台账是唯一的溯源位置：`SKILL.md` 的 frontmatter 与正文中均不重复记录上游出处或提交哈希，也不为标记上游版本添加 `version` 字段。

## 格式

```markdown
# Generation Info

- **Source:** <https://github.com/{owner}/{repo}/tree/{sha}/{path}>
```

- `Source` 链接用尖括号包裹，将仓库、路径与提交固定在同一字符串中，避免信息不一致。模板中的 `{...}` 为占位符。
- `{path}`：集成型指向技能目录（可能包含附件与脚本）；提炼型指向取材的文档目录，跨目录取材时指向仓库根（写作 `tree/{sha}`，不带子路径）。
- 上游非 Git 仓库（gist、URL、本地目录）时，`Source` 写 `<原始地址>` 并注明 `(fetched YYYY-MM-DD)`。

两种模式共用 `## Local Changes` 标题，正文格式不同。

集成型使用逐处差异表：

```markdown
## Local Changes

| Upstream place        | Change | Why               |
| --------------------- | ------ | ----------------- |
| Step 10 `Open the PR` | 删除   | 本地使用，不开 PR |
```

- `Upstream place` 使用标题或步骤号，不使用行号，以免上游改动后失效。
- 表中每一行均需对应真实差异；不再对应的行应删除，遗漏的应补齐。

提炼型不记录逐处差异，使用无序列表：

```markdown
## Local Changes

- 每条一行，记录一个本地决策；无本地决策时省略整节。
```
