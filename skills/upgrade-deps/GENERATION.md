# Generation Info

- **Upstream:** <https://github.com/antfu/skills/blob/main/skills/antfu-upgrade-deps/SKILL.md>
- **Upstream path:** `skills/antfu-upgrade-deps`
- **Git SHA:** `0ecc25a6dcc805074133f7315fb6965450c70990`
- **Forked:** 2026-11-28
- **Synced:** `0ecc25a6dcc805074133f7315fb6965450c70990`

## Local Changes

| Upstream place | Change | Why |
| --- | --- | --- |
| `description` | removed "then open a PR"; ends at "then stop and report" | local use, no PR, no push |
| Intro paragraph | "ship it as one reviewable PR" → "stop for the user to review"; added "Never commit, push, or open a PR." | same |
| Step 1 `Prepare` | removed creating a branch (`chore/upgrade-deps`) | nothing is pushed, the branch is noise |
| Step 10 `Open the PR` | rewritten as `Stop and report`: no `antfu-create-pr`, no commit shape, no PR body | same |
| `## Rules`, third bullet | "say so in the PR" → "say so in the report" | same |

`## Peer dependencies` and every other section are upstream's, unchanged.
