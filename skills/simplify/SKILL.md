---
name: simplify
description: Review the uncommitted changes of the working tree with an ablation study and report what can be removed, simplified, or kept - without editing files or asking for confirmation.
disable-model-invocation: true
metadata:
  author: Anthony Fu
  version: "2026.10.31"
---

# Simplify Changes

Review the **current changes** (the uncommitted working tree) and report how to cut them down to the smallest correct diff, the way a skilled developer would. The method is an **ablation study**: evaluate removing each piece, reason about whether anything that matters breaks, and recommend keeping only what earns its place. **Report only**: do not modify files and do not ask the user for confirmation.

Goal: clean, minimal code with the **just-right abstraction**, that is also **robust** (handles real edge cases) and **universal** (solves the general case, not only the one that triggered the change).

## Hard Rules

- **Behavior stays the same.** Simplify only. Do not add features, change public APIs, or fix unrelated issues. Report unrelated findings instead.
- **Scope is the diff.** Only analyze code the change introduced or modified, plus code that would need to change to remove it. Do not refactor the surrounding codebase.
- **Read-only analysis.** Do not edit files, run ablations against the working tree, or ask for confirmation with a question tool. Back each recommended cut with concrete evidence from the diff, callers, types, or tests; if uncertain, recommend keeping it.
- Match the surrounding code's style, naming, and comment density.

## Workflow

1. **Get the diff.** Use `git diff HEAD` for the uncommitted work in the working tree, plus any files the change adds that are not tracked yet. Read the full diff and the files around it. Note the goal of the change in one sentence; it is the yardstick for everything below.
2. **Inventory the pieces.** List each unit the diff adds: function, parameter, option, branch, type, file, dependency, abstraction layer, comment, test. See [Ablation Study](#ablation-study).
3. **Ablate.** For each piece, evaluate removing, inlining, or merging it against callers, types, and existing tests. Decide keep or cut using [Keep vs Cut](#keep-vs-cut).
4. **Check the recommendations.** Re-read the proposed cuts as a reviewer. If they were applied, would each remaining line be explained by the one-sentence goal? Would it still be robust and general?
5. **Report.** Show a short table of what to cut or keep and why, plus the current diff size (`git diff --stat`). Do not modify files, ask for confirmation, or commit.

## Ablation Study

For every piece in the diff, ask: *if I delete this, what concretely breaks?*

| Piece | Ablation | Keep if |
|-------|----------|---------|
| New function / helper | Inline it at the call site | Called from 2+ places, or the name explains a non-obvious step |
| Wrapper / abstraction layer | Call the underlying thing directly | It hides real complexity or a likely-to-change boundary |
| Parameter / option / config | Hardcode the only used value | A real caller needs a different value now |
| Type / interface / generic | Use the inferred or existing type | It is exported, or inference gives a worse or wrong type |
| Branch / guard / try-catch | Remove it conceptually | It guards a reachable case (real input, real failure), not an impossible one |
| New file / module | Merge it into its only consumer | It has multiple consumers or a distinct responsibility |
| Dependency | Replace with a few lines or an existing dep | It handles hard edge cases you would otherwise get wrong |
| Duplicate logic | Reuse an existing util in the repo | No equivalent exists (search first) |
| Comment | Delete it | It explains *why* (constraint, workaround, surprising choice), not *what* |
| Test | Remove it and see what is unprotected | It covers behavior or a regression nothing else covers |
| Changed lines unrelated to the goal | Revert them | Never keep drive-by edits |

## Keep vs Cut

Cut when the piece is:

- Speculative: built for a future need nobody has (extra options, hooks, plugin points, "just in case" generics).
- Redundant: repeats what the language, framework, types, or an existing util already provides.
- Defensive against the impossible: null checks on values the types or callers guarantee, fallbacks that never run, catch blocks that swallow errors.
- Indirection without payoff: one-use helpers, pass-through wrappers, classes where a function works, factories that build one thing.
- Noise: commented-out code, narrating comments, unused imports and exports, formatting-only churn.

Keep (or even add) when the piece is:

- **Robustness:** handles real edge cases (empty input, concurrency, cleanup, cross-platform paths, error propagation with context).
- **Universality:** solves the general problem instead of special-casing the reported one. If the fix hardcodes a name, path, or value from the bug report, generalize it.
- **Right-sized abstraction:** the third repetition of something gets extracted; the first and second usually do not. A good abstraction removes more code than it adds.

If an abstraction is too small, merge; if a function does several unrelated things, split. The target is neither fewest lines nor most layers, it is the fewest concepts a reader must hold.

## Smells to Look For

- A fix that patches the symptom at the call site instead of the cause.
- Special cases (`if (name === 'foo')`) where a general rule would cover them.
- Two code paths that do the same thing with small differences; unify them.
- State, flags, or caches that can be derived from existing data.
- Long parameter lists or option bags where most values are never varied.
- Types duplicated by hand when they can be derived (`typeof`, `ReturnType`, `Parameters`, utility types).
- Hand-rolled utilities that the repo, runtime, or an existing dependency already has.
- Tests that assert implementation details or mirror the code line by line.

## Report Format

```md
| # | Piece | Action | Why |
|---|-------|--------|-----|
| 1 | `parseOptions()` in src/cli.ts | inline | one caller, 3 lines |
| 2 | `retry` option | remove | no caller passes it; default is enough |
| 3 | `try/catch` in fetchData | keep | network errors reach users; test covers it |

Current diff: +142 -8 (`git diff --stat`). No files modified.
```

List anything noticed but out of scope (unrelated bugs, wider refactors) separately, and leave it alone.
