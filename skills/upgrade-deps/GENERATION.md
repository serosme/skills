# Generation Info

- **Source:** <https://github.com/antfu/skills/tree/cc6da2c38a4cd58ffd904f5841408b164b3f1436/skills/antfu-upgrade-deps>

## Local Changes

| Upstream place | Change                                                                      | Why                         |
| -------------- | --------------------------------------------------------------------------- | --------------------------- |
| `name`         | `antfu-upgrade-deps` → `upgrade-deps`                                       | 去掉 `antfu` 前缀           |
| `description`  | 改为 stop and report                                                        | 不提交、不推送、不开 PR     |
| frontmatter    | 新增 `disable-model-invocation: true`                                       | 仅手动调用                  |
| Intro          | 改为停在用户 review；补 `Never commit, push, or open a PR.`                 | 改动留在工作区              |
| Workflow       | 9 步：不建分支；只做应用内升级判断；不维护 peer range；升级后停在报告       | 本地不发布、不逐项提问      |
| `## Rules`     | 第三条改为在报告说明；末条改为 `no breaking change for us`，证据指向 step 4 | 没有 PR；证据只指向现有步骤 |
