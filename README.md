# myai

This repo is a personal, opinionated skill and settings set for coding agents. It helps make AI agents more senior and trustworthy.

It was created as a custom alternative to [Superpowers](https://github.com/obra/superpowers) and [addyosmani's agent skills](https://github.com/addyosmani/agent-skills).

## What This Is

`myai` is a toolbox for agent-assisted software work:

- Atomic skills for specific tasks like research, skills writing, creating UI mockups and so on.
- Composable workflows that connect multiple skills for larger tasks, eg planning, implementation, and review.
- Philosophy docs that define the rules and core ideas behind the skills and workflows.
- An installable `engineering-principles` skill that gives agents the coding,
  architecture, testing, tooling, and setup principles even when root docs are
  not installed.

Those skills are distilled from personal experience in software development, problem solving and AI orchestration. This helps reduce babysitting and align agent solutions with the author's preferences.

> NOTE! This repo contains opinionated coding rules. Senior engineers may disagree with some of them. For other users, especially non-engineers, this repo is a good default and can be used as-is. Anyway, cherry pick and modify if needed.

## Why Use It

By default, AI agents approach tasks and problems through generic patterns they were trained on. This forces humans to spend lots of time on planning, orchestration, and manual review.

This repo helps reduce that overhead by providing agents with guidance and verified patterns.

Examples of reusable habits in this repo:

- Design before implementing when requirements are unclear.
- Debug from symptoms to root cause, not from guess to patch.
- Prefer trustworthy tests and runtime checks over fake coverage.
- Review for bugs, regressions, missing evidence, and maintainability during implementation.
- Keep scope bounded and delegate only through explicit role boundaries.
- Never claim something is fixed, complete, passing, or release-ready without
  fresh double checks.

## Installation

There are multiple installation layers:

```mermaid
flowchart TD
  A[Install skills] --> B[Agents can discover skills on demand]
  C[Install injector] --> D[using-my-skills helper is present at session start]
  B --> E[Normal skill workflows]
  D --> E
  F[Additonal hooks/plugins] --> G[Help with specific tasks]
```

### Recommended Skills Installation Method

See [Catalog](#catalog) below to cherry pick needed skill sets.

### Manual Skills Selection

```bash
npx -y skills add quick-brown-foxxx/myai
```

### Force Install Or Update All Skills Non-Interactively

```bash
npx -y skills add quick-brown-foxxx/myai \
  --global \
  --skill "*" \
  --agent claude-code universal kilo codex opencode \
  -y
```

### Additional Hooks

**myai skills guide injector:**

This helps AI agents to better understand available workflows and roles.

> NOTE! This guide skill expects all skills from this repo to be installed.
> Edit `using-my-skills` skill to adjust to your installed skills.

**gpt5-style helper:**

Injects a style guide into system prompt and repeats it from time to time.
Is needed because gpt-5* models family have very poor
default text/documentation writing style.

#### Claude Code

TODO

#### Opencode

Add this to `opencode.json`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    [
      "myai@git+https://github.com/quick-brown-foxxx/myai.git",
      {
        "usingMySkills": { "enabled": true }, // myai skills guide auto injection
        "gpt5StyleHelper": { "enabled": true } // writing style for gpt-5*
      }
    ]
  ]
}
```

Restart OpenCode after changing plugin config.

For **OpenCode V2**, use the `plugins` key and the object form. V2 discovers
`.opencode/plugins/` automatically, and the plugin entrypoint supports both
hosts:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "myai@git+https://github.com/quick-brown-foxxx/myai.git",
      "options": {
        "usingMySkills": { "enabled": true }, // myai skills guide auto injection
        "gpt5StyleHelper": { "enabled": true } // writing style for gpt-5*
      }
    }
  ]
}
```

> **Updating git-installed plugins:** OpenCode usually not auto updates plugins installed from git.
> To force an update, quit OpenCode, remove the plugin directory under the
> OS cache path (`~/.cache/opencode/packages/` on Linux,
> `~/Library/Caches/opencode/packages/` on macOS,
> `%LOCALAPPDATA%\\opencode\\Cache\\packages\\` on Windows), then restart
> OpenCode. For reproducible installs and auto updates, prefer pinning the git plugin to a commit
> SHA, eg `myai@git+https://github.com/quick-brown-foxxx/myai.git#<sha>`.

#### KiloCode

KiloCode is based on OpenCode and supports the same plugin API. This repo has
KiloCode project config and a canonical plugin entrypoint:

```text
kilo.json
.kilo/plugin/index.js -> re-exports from .opencode/plugins/
```

Add this to `kilo.json`:

```jsonc
{
  "$schema": "https://app.kilo.ai/config.json",
  "plugin": [
    [
      "myai@git+https://github.com/quick-brown-foxxx/myai.git",
      {
        "usingMySkills": { "enabled": true }, // myai skills guide auto injection
        "gpt5StyleHelper": { "enabled": true } // writing style for gpt-5*
      }
    ]
  ]
}
```

Restart KiloCode after changing plugin config.

> **Updating git-installed plugins:** KiloCode uses the same cache as OpenCode
> (`~/.cache/opencode/packages/` on Linux). To force an update, quit KiloCode,
> remove the plugin directory from the cache, then restart. For reproducible
> installs, pin to a commit SHA:
> `myai@git+https://github.com/quick-brown-foxxx/myai.git#<sha>`.

When running KiloCode from this project directory, the `.kilo/plugin/index.js`
entrypoint is auto-discovered — no config changes needed.

#### Other Tools

Install the `using-my-skills` skill manually. Note that this is less
reliable than the auto-injection.

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'using-my-skills'
```

> No alternative installation methods for `gpt5-style helper` now.

Restart OpenCode after changing plugin files or config.

## Useful files for humans

Those files help to understand philosophies behind this repo and author's approaches to engineering and AI orchestration.

- `skills/README.md` - skill catalog, workflow map, tag policy, and
  compatibility notes.
- `SKILLS-PHILOSOPHY.md` - how skills fit together in workflows.
- `ENGINEERING-PHILOSOPHY.md` - coding, architecture, testing, tooling, and
  project setup principles. The installable agent-facing copy is
  `skills/engineering-principles/SKILL.md`.

## Workflows

- Plan when scope or implementation order is unclear. Use the planning skills as needed.
- Implement in small slices and check the actual behavior.
- For bugs, trace the cause and prove the original path works.
- Review material risks and verify fixes before reporting completion.

## Philosophy

The skill philosophy is about process discipline:

- Skills are reusable capability modules, not one-off prompt tricks.
- Workflows compose skills explicitly and follow the task scope.
- Ceremony scales with task size, ambiguity, risk, and delegation.
- Completion claims require fresh evidence.

The engineering philosophy is about software substance:

- Build pits of success with types, validation, linters, CI, and clear structure.
- Prefer explicitness over guesswork and cleverness.
- Validate external boundaries early.
- Treat expected errors as values and programming errors as bugs.
- Prefer real integration and runtime evidence over mocked confidence.
- Separate code by responsibility and change axis.
- Use one strict tool per job.

The same engineering philosophy is available to installed agents as the
`engineering-principles` skill and should be loaded before coding-related work.

## Catalog

The bootstrap points agents to focused skills and short workflows:

```mermaid
flowchart TD
  B[Bootstrap: using-my-skills] --> W[Composable workflows]
  W --> S[Atomic skills]

  W --> W1[Short recipes for one coherent step of work such as implementation or research]
  S --> S1[Focused capability loaded for a concrete need]
```

| Layer | Purpose | Current status |
| --- | --- | --- |
| Bootstrap | Workflow routing | `using-my-skills` plus Claude/OpenCode injectors |
| Composable workflows | Explicit recipes made from several skills | Documented below |
| Atomic skills | Focused task-specific capabilities | Implemented as `skills/*/SKILL.md` |

The important boundary: current skills and workflows do not silently advance a
session. The user or active agent decides the next phase.

The full canonical map lives in `skills/README.md`. This root catalog is the
install-oriented summary for quickly choosing a skill set.

### Bootstrap

The Claude and OpenCode adapters can inject the bootstrap at session start.

| Skill | Primary role |
| --- | --- |
| `using-my-skills` | Route work to the skills it needs |

### Core Engineering Principles

This foundational skill should load before any coding-related work: coding,
debugging, architecture, planning, API design, testing, review, refactoring,
CI/CD, release automation, security, performance, and project setup.

| Skill | Primary role | Notes |
| --- | --- | --- |
| `engineering-principles` | Apply local engineering standards for coding, architecture, testing, tooling, errors, and setup | Fundamental; load before focused coding workflow skills |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'engineering-principles'
```

### Planning And Design

Use when the goal is vague, large, visual, or needs design before implementation.

| Skill | Primary role | Notes |
| --- | --- | --- |
| `idea-sharpening` | Refine vague ideas into sharper concepts | - |
| `brainstorming` | Turn understood features into technical specs | - |
| `planning-implementation` | Plan ordered slices and verify them | - |
| `architecting-changes` | Decide boundaries, ownership, and routing | May look opinionated! |
| `visual-mockups` | Explore UI layouts and diagrams visually with the human | - |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'idea-sharpening' \
  -s 'brainstorming' \
  -s 'planning-implementation' \
  -s 'architecting-changes' \
  -s 'visual-mockups'
```

### Implementation And Verification

Use after a plan exists or when a bounded implementation slice is ready.

| Skill | Primary role |
| --- | --- |
| `git-worktrees` | Choose worktree locations and keep nested checkouts out of tooling scans |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'git-worktrees'
```

### Reusable Workflow Helpers

Use these at any stage when a specific risk or uncertainty appears.

These helpers are **very** useful when agents are losing focus or need to steer back to the task.

| Skill | Primary role |
| --- | --- |
| `prototype-first` | Validate risky assumptions before full implementation |
| `doubt-early` | Challenge uncertain plans or decisions with fresh context |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'prototype-first' \
  -s 'doubt-early'
```

### Testing

Use when deciding what behavior needs proof and how to verify it credibly.

> Note! All testing skills are opinionated!

| Skill | Primary role |
| --- | --- |
| `high-level-testing-strategy` | Decide what behavior needs proof |
| `architecting-test-infra` | Design scalable test fixtures and environments |
| `manual-testing` | Verify real runtime behavior through browser, API, CLI, or infra |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'high-level-testing-strategy' \
  -s 'architecting-test-infra' \
  -s 'manual-testing'
```

### Debugging And Bug Prevention

Use for unexpected behavior, failing tests, CI failures, flaky behavior, and
runtime bugs.

| Skill | Primary role |
| --- | --- |
| `systematic-debugging` | Reproduce, localize, hypothesize, fix, and verify failures |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'systematic-debugging'
```

### Domain-Specific Skills

Use these during larger workflows when the task crosses a domain boundary.

| Skill | Primary role |
| --- | --- |
| `setting-up-projects` | Bootstrap new projects: choose project shape, directory layout, and setup checklist for any language or ecosystem |
| `setting-up-backends` | Bootstrap new backend services and API/worker repos: service layout, app factory, wiring rules, infrastructure deferral |
| `openai-ai-integration` | Integrate an OpenAI-compatible LLM API: official SDK, chat completions, configurable base URL/model/reasoning, structured output with healing parse, retries |
| `api-design` | Design stable APIs, protocols, and programmable boundaries |
| `api-contracts` | Choose the single source of truth for an API contract: shared runtime schemas vs. an OpenAPI document |
| `building-backends` | Design backend, service, worker, or API architecture: thin transport, reusable core, transaction ownership, auth boundaries, and workers |
| `writing-scripts` | Create standalone single-file scripts, automation, and tiny CLI tools for any language or ecosystem |
| `creating-slides` | Set up an open-slide workspace and hand deck authoring to its auto-installed agent skills |
| `security-and-hardening` | Harden user input, auth, secrets, files, sessions, and integrations |
| `ci-cd-and-automation` | Configure CI/CD, quality gates, and deployment automation |
| `release-automation-small-repos` | Build small release/publishing automation repositories |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'setting-up-projects' \
  -s 'setting-up-backends' \
  -s 'openai-ai-integration' \
  -s 'api-design' \
  -s 'api-contracts' \
  -s 'building-backends' \
  -s 'writing-scripts' \
  -s 'creating-slides' \
  -s 'security-and-hardening' \
  -s 'ci-cd-and-automation' \
  -s 'release-automation-small-repos'
```

### Atomic And Task-Specific Skills

Use these for focused support tasks that can appear inside larger workflows.

| Skill | Primary role | Notes |
| --- | --- | --- |
| `how-to-write-skills` | Create or refine portable, discoverable skills | Opinionated! |
| `manual-interacting-with-claude-code-via-cli` | Verify Claude Code CLI behavior with real `claude` commands | - |
| `manual-interacting-with-codex-via-cli` | Verify Codex CLI behavior with real `codex` commands | - |
| `manual-interacting-with-opencode-via-cli` | Verify OpenCode CLI behavior with real `opencode` commands | - |
| `ai-edge-research` | Research upstream adoption and AI tooling signals in communities | - |
| `writing-upstream-bug-reports` | Prepare evidence-backed upstream bug reports for maintainers | - |

To install:

```bash
npx -y skills add quick-brown-foxxx/myai \
  -s 'how-to-write-skills' \
  -s 'manual-interacting-with-claude-code-via-cli' \
  -s 'manual-interacting-with-codex-via-cli' \
  -s 'manual-interacting-with-opencode-via-cli' \
  -s 'ai-edge-research' \
  -s 'writing-upstream-bug-reports'
```

## License

[MIT](LICENSE)
