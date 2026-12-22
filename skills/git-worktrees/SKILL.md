---
name: git-worktrees
description: >-
  Use when choosing where to create a Git worktree or when a local .worktrees
  directory causes problems with Git, search, lint, builds, tests, or editors.
license: MIT
metadata:
  tags: implementation, tooling
---

# Git Worktrees

## Choose a Location

Follow the user's instructions and reuse an existing project convention, such
as `.worktrees/` or `worktrees/`.

| Project without a convention | Default |
| --- | --- |
| New or small | Prefer `.worktrees/<branch>/` at the repository root. |
| Medium | Prefer `.worktrees/<branch>/` if tooling can exclude it without broad config changes. Otherwise use an external location. |
| Large or mature | Prefer an external location to keep extra checkouts out of repo-wide scans. |

Use an external path such as `~/.config/myai/worktrees/<project>/<branch>/` when
the local layout would disrupt tooling or require intrusive changes.

## Check Ignore Rules

When creating a local `.worktrees/`, check the root `.gitignore` first. Add
`/.worktrees/` if the directory is not already ignored. Confirm the rule with
`git check-ignore -v -- .worktrees/`.

If search, lint, builds, tests, or editors start picking up the nested checkouts,
check the relevant tool's own excludes. Some tools do not use `.gitignore`.
Add a narrow exclude where needed and rerun the affected check.
