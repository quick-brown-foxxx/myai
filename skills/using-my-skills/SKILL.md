---
name: using-my-skills
description: >-
  Use when starting a session unless the host already injected this bootstrap. Route work to the myai skills it needs.
license: MIT
metadata:
  tags: bootstrap, orchestration, planning
---

# Using Skills

If the host injected this guide, it is already loaded. For coding work, load
`engineering-principles` first. Enter at the decision in front of you and load
another skill only when its condition applies. Small, clear tasks can go
straight to the change and a focused check.

## Workflow Routes

### Design and Plan

```mermaid
flowchart LR
  A{What is unclear?}
  A -->|Goal| B[idea-sharpening]
  A -->|Design| C[brainstorming]
  A -->|Work order| D[planning-implementation]
  B -.->|Design still open| C
  C -.->|Boundaries| E[architecting-changes]
  C -.->|Visual choice| F[visual-mockups]
  C -.->|Slices need ordering| D
```

### Implement, Verify, and Debug

```mermaid
flowchart LR
  A[Make a focused change] --> B[Check behavior]
  B -.->|Proof unclear| C[high-level-testing-strategy]
  B -.->|Need runtime evidence| D[manual-testing]
  C -.->|Fixtures or setup are weak| E[architecting-test-infra]
  B -->|Unexpected failure| F[systematic-debugging]
  F -->|Cause established| A
  F -.->|Recurring and needs a decision| G[Escalate with evidence]
  B -->|Evidence supports outcome| H[Report result]
```

Use `planning-implementation` for several verified slices and `git-worktrees`
when choosing a worktree location or checking its ignore rules.

### Set Up and Ship

```mermaid
flowchart LR
  A[Starting a project] --> B[setting-up-projects]
  C[Scaffolding a backend] --> D[setting-up-backends]
  D -.->|Service ownership| E[building-backends]
  D -.->|Wire contract| F[api-contracts]
  G[CI gates or rollout] --> H[ci-cd-and-automation]
  I[Package or publish artifacts] --> J[release-automation-small-repos]
```

Use `prototype-first` when an assumption needs an experiment. Use `doubt-early`
when a decision needs independent challenge. Both can help at any phase.

## Scope and Evidence

Follow the user's scope and host controls. A plan-only request ends with the
plan. Match completion claims to fresh evidence and report gaps that affect
what you can claim.
