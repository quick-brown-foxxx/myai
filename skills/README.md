# Skill Map

This is the central map for the skill set in this repository.

Use this file to understand:

- how skills are organized conceptually
- which workflows compose multiple skills
- which skills fit feature, bugfix, greenfield, review, research, and release work
- which tags and workflow maps should be used when updating skill files later

For the philosophy behind this map, see `../SKILLS-PHILOSOPHY.md`.
For coding, architecture, testing, tooling, and project setup principles, see
`engineering-principles` and the human-facing `../ENGINEERING-PHILOSOPHY.md`.

## Directory Model

`skills/` is intentionally flat and canonical.

```text
skills/
|-- api-design/
|   \-- SKILL.md
|-- systematic-debugging/
|   \-- SKILL.md
|-- manual-testing/
|   \-- SKILL.md
\-- ...
```

The category structure below is logical, not physical. Do not move skill folders
into nested category directories unless platform discovery is redesigned first.

## Layer Model

```mermaid
flowchart TD
  W[Composable workflows] --> S[Atomic skills]

  W --> W1[Short recipes for one coherent unit of work]
  S --> S1[Focused reusable capability modules]
```

| Layer | Role | Current status |
| --- | --- | --- |
| Atomic skills | Focused capabilities loaded for concrete needs | Implemented as `skills/*/SKILL.md` |
| Composable workflows | Short explicit recipes made from several skills | Documented here and inside some skills |

## Skill Relationship Rules

This map uses only canonical skill names that exist under `skills/`.

Skill files that participate in a named workflow should include a small workflow
map near the top of `SKILL.md`, before detailed instructions. This helps agents
understand related skills at runtime.

Good workflow maps show:

- the current skill's place in the workflow
- sibling skills that may need to be loaded
- conditional branches, not mandatory chains
- next steps as recommendations, not required phase transitions
- final verification or handoff points when relevant

Recommended shape:

```text
current-skill
  -> next-skill                 (normal next step)
  -> optional-skill             (only when condition is true)
  -. soft recommendation .-> later-workflow
```

Good references in the current set:

- `high-level-testing-strategy` has a compact testing skill map.
- `planning-implementation` shows planning outputs and review checkpoints.

## Tag Policy

Tags are a relationship vocabulary for humans and agents and for future skill metadata
updates later. They should explain where a skill lives in workflows, not provide
a one-off label for every topic.

Rules:

- Use lowercase kebab-case tags only.
- Give a skill 1 to 4 tags, as useful.
- Reuse tags across multiple skills.
- Avoid one-time tags unless more skills with that tag are expected soon.
- Skills in the same workflow should share a workflow tag.
- Prefer workflow and relationship tags over product or technology labels.
- Do not use tags to reference skills that are not canonical in this repo.

Store tags in skill frontmatter as `metadata.tags`, using a comma-separated
string to stay compatible with platforms that treat `metadata` as a string map:

```yaml
metadata:
  tags: planning, implementation, verification
```

This is intentionally not YAML-native `tags: [planning, implementation]`.
Some skill formats use top-level tag arrays, but OpenCode and the Agent Skills
spec currently treat `metadata` as the portable extension point and expect its
values to be strings. If this repository later targets a consumer that supports
first-class tag arrays, migrate deliberately instead of keeping duplicate tag
sources in sync.

Shared workflow tags:

| Workflow area | Shared tag | Core skills |
| --- | --- | --- |
| Bootstrap / Routing | `bootstrap` | `using-my-skills` |
| Planning / Ideation | `planning` | `idea-sharpening`, `brainstorming`, `planning-implementation` |
| Implementation loop | `implementation` | `planning-implementation`, `git-worktrees` |
| Testing | `testing` | `high-level-testing-strategy`, `architecting-test-infra`, `manual-testing` |
| Debugging / Bug prevention | `debugging` | `systematic-debugging` |
| Research | `research` | `ai-edge-research` |
| Release / Operations | `release` | `ci-cd-and-automation`, `release-automation-small-repos` |
| Project Setup / Bootstrap | `setup` | `setting-up-projects`, `setting-up-backends` |

Common relationship tags:

```text
architecture, automation, boundaries, design, documentation, domain,
hardening, ideation, operations, quality, risk-reduction, root-cause,
subagents, upstream, verification
```

## Catalog

The catalog lists every canonical skill once, grouped by its primary role.

### Bootstrap And Routing

| Skill | Primary role | Tags |
| --- | --- | --- |
| `using-my-skills` | Route work to the skills it needs | bootstrap, orchestration, planning |

Claude-style hooks and the OpenCode/KiloCode plugin can inject the bootstrap.
Plain skill installs load it on demand.

### Core Engineering Principles

`engineering-principles` is the installable agent-facing copy of the repository's
engineering philosophy. Load it before any coding-related work begins, then load
the more specific workflow or domain skill for the current phase.

| Skill | Primary role | Tags |
| --- | --- | --- |
| `engineering-principles` | Apply local engineering standards for coding, architecture, testing, tooling, errors, and setup | architecture, implementation, testing, quality |

### Planning And Design

| Skill | Primary role | Tags |
| --- | --- | --- |
| `idea-sharpening` | Refine vague ideas into sharper concepts | planning, ideation, risk-reduction |
| `brainstorming` | Turn understood features into technical specs | planning, ideation, design |
| `planning-implementation` | Plan ordered slices and verify them | planning, implementation, verification |
| `architecting-changes` | Decide boundaries, ownership, and routing | planning, architecture, boundaries |
| `visual-mockups` | Explore UI layouts and diagrams visually with the human | planning, design |

### Implementation And Verification

Use `planning-implementation` for verified slices and `git-worktrees` when
choosing a worktree location or checking its ignore rules.

| Skill | Primary role | Tags |
| --- | --- | --- |
| `git-worktrees` | Choose worktree locations and keep nested checkouts out of tooling scans | implementation, tooling |

### Reusable Workflow Helpers

Help steer other workflows and keep them focused. They can be used at any stage
when a specific risk or uncertainty appears.

| Skill | Primary role | Tags |
| --- | --- | --- |
| `prototype-first` | Validate risky assumptions before full implementation | planning, implementation, risk-reduction |
| `doubt-early` | Challenge uncertain plans or decisions with fresh context | planning, review, risk-reduction |

### Testing

| Skill | Primary role | Tags |
| --- | --- | --- |
| `high-level-testing-strategy` | Decide what behavior needs proof | testing, planning, verification |
| `architecting-test-infra` | Design scalable test fixtures and environments | testing, architecture, verification |
| `manual-testing` | Verify real runtime behavior through browser, API, CLI, or infra | testing, verification, operations |

### Debugging And Bug Prevention

| Skill | Primary role | Tags |
| --- | --- | --- |
| `systematic-debugging` | Reproduce, trace, fix, and verify failures. Add safeguards where useful. | debugging, root-cause, verification |

### Domain-Specific Skills

Use these during larger workflows when the task crosses a domain boundary.

| Skill | Primary role | Tags |
| --- | --- | --- |
| `setting-up-projects` | Bootstrap new projects: choose project shape, directory layout, and setup checklist for any language or ecosystem | domain, setup, architecture |
| `setting-up-backends` | Bootstrap new backend services and API/worker repos: service layout, app factory, wiring rules, infrastructure deferral | domain, setup, architecture |
| `openai-ai-integration` | Integrate an OpenAI-compatible LLM API: official SDK, chat completions, configurable base URL/model/reasoning, structured output with healing parse, retries | domain, api, automation |
| `api-design` | Design stable APIs, protocols, and programmable boundaries | domain, architecture, boundaries |
| `api-contracts` | Choose and enforce one source of truth for an API contract: shared runtime schemas vs. an OpenAPI document | domain, architecture, boundaries |
| `building-backends` | Design backend, service, worker, or API architecture: thin transport, reusable core, transaction ownership, auth boundaries, and workers | domain, architecture, backend |
| `writing-scripts` | Create standalone single-file scripts, automation, and tiny CLI tools for any language or ecosystem | domain, scripts, automation |
| `creating-slides` | Set up an open-slide workspace and hand deck authoring to its auto-installed agent skills | domain, design |
| `security-and-hardening` | Harden user input, auth, secrets, files, sessions, and integrations | domain, hardening, boundaries |
| `ci-cd-and-automation` | Configure CI/CD, quality gates, and deployment automation | domain, automation, release, operations |
| `release-automation-small-repos` | Build small release/publishing automation repositories | domain, automation, release |

### Other: Atomic / Task-specific

Small focused skills for specific tasks.

| Skill | Primary role | Tags |
| --- | --- | --- |
| `how-to-write-skills` | Create or refine portable, discoverable skills | documentation, quality |
| `manual-interacting-with-claude-code-via-cli` | Verify Claude Code CLI behavior with real `claude` commands | testing, verification, operations |
| `manual-interacting-with-codex-via-cli` | Verify Codex CLI behavior with real `codex` commands | testing, verification, operations |
| `manual-interacting-with-opencode-via-cli` | Verify OpenCode CLI behavior with real `opencode` commands | testing, verification, operations |
| `ai-edge-research` | Research current practitioner adoption and AI tooling signals | research |
| `writing-upstream-bug-reports` | Prepare evidence-backed upstream bug reports for maintainers | debugging, upstream, documentation |

## Workflow Maps

Start at the decision you need to make. A small, clear change may only need a
focused edit and check. Use `engineering-principles` for coding work. The user's
scope controls when to stop, and completion claims need evidence.

```mermaid
flowchart LR
  A[Ideation and planning] -.->|Ready to build| B[Implementation]
  A -.->|Proof needs design| C[Testing]
  B -.->|Proof needs design| C
  B -.->|Unexpected failure| D[Debugging]
  D -.->|Fix ready to prove| C
  E[Greenfield setup] -.->|Deployment or publishing in scope| F[CI and releases]
```

### Ideation, Design, and Planning

Enter wherever the uncertainty is. The dotted handoffs apply only if that
question is still open.

```mermaid
flowchart LR
  A{What is unclear?}
  A -->|Problem or outcome| B[idea-sharpening]
  A -->|Design| C[brainstorming]
  A -->|Order or dependencies| D[planning-implementation]
  B -.->|Design still open| C
  C -.->|Ownership or boundaries| E[architecting-changes]
  C -.->|Visual choice| F[visual-mockups]
  C -.->|Slices need ordering| D
  D -.->|Proof unclear| G[high-level-testing-strategy]
```

An idea session can stop once the user, problem, and success criteria are clear.
A design session can stop once the approach and trade-offs are settled. A plan
is ready when dependencies, slices, and verification are clear. A plan-only
request ends with the plan.

### Implementation and Verification

Enter when the change is clear enough to make. Use `planning-implementation`
for larger work that needs verified slices, and `git-worktrees` when choosing a
worktree location or checking its ignore rules.

```mermaid
flowchart LR
  A[Make a focused change] --> B[Run relevant checks]
  B --> C[Inspect behavior evidence]
  B -->|Straightforward failure| A
  B -.->|Needs investigation| D[systematic-debugging]
  D -->|Cause established| A
  C -.->|Proof unclear| E[Testing and runtime proof]
  C -.->|Risk warrants review| F[Review the change]
  F -->|Finding needs a fix| A
  F -->|Satisfied| G[Report evidence and gaps]
  C -->|Evidence sufficient| G
```

Stop when the evidence supports the requested outcome or a blocker needs a
decision. Report gaps that affect what you can claim.

### Testing and Runtime Proof

Enter when deciding what to prove, or when runtime evidence is needed.
A clear case with a working suite can go straight to an automated check.

```mermaid
flowchart TD
  A[Behavior needs proof] --> B{Case or proof unclear?}
  B -- Yes --> C[high-level-testing-strategy]
  B -- No --> D{What proof fits?}
  C --> D
  D -- Automated --> E[Write and prove the check]
  D -- Runtime --> F[manual-testing]
  E -. Weak fixtures or isolation .-> G[architecting-test-infra]
  F -. Environment needs reusable setup .-> G
  G --> D
  E -. Runtime confirmation needed .-> F
  E --> H[Check evidence against the claim]
  F --> H
```

Stop when the evidence covers the behavior at risk. For a regression, check
that the case catches the original bug when practical. If a check is blocked
or covers a substitute path, report what remains unproven.

### Debugging and Escalation

Enter `systematic-debugging` for unexpected behavior, flaky checks, or recurrent
failures. A recurring patch location can signal an unclear rule or design problem.

```mermaid
flowchart TD
  A[systematic-debugging] --> B[Reproduce and trace the failure]
  B -->|Cause established| C[Fix at the source]
  C --> D[Prove the original path]
  D -.->|Proof unclear| E[Testing and runtime proof]
  B -.->|Fixes keep returning| F[Compare incidents and earlier fixes]
  F -->|Rule, evidence, or design needs a decision| G[Escalate with evidence]
  F -->|Cause established| C
```

Stop when the original path has been verified, or hand back the evidence and
the decision needed before another patch.

### Greenfield Setup

```mermaid
flowchart LR
  A{What needs setup?}
  A -->|Project shape and tools| B[setting-up-projects]
  A -->|Backend skeleton and wiring| C[setting-up-backends]
  B -.->|Project includes a backend| C
  C -.->|Service ownership| D[building-backends]
  C -.->|Wire contract| E[api-contracts]
  B --> F[Verify the requested skeleton]
  C --> F
```

Enter for a new project or service, or when one of these setup decisions is
explicitly in scope. Stop when the requested skeleton starts and its relevant
baseline checks work.

### CI, Deployment, and Releases

```mermaid
flowchart LR
  A{What is changing?}
  A -->|Gates or rollout| B[ci-cd-and-automation]
  A -->|Sync, package, tag, or publish| C[release-automation-small-repos]
  B --> D[Run affected gates]
  D -.->|Deployment in scope| E[Check the deployed path]
  C --> F[Install or smoke-test the artifact]
  F -.->|Publication in scope| G[Check the pipeline or publish result]
```

Start with the part the task changes. Stop when the pipeline or artifact
evidence supports the requested claim. State which stages could not be exercised.

### Helpers at Any Phase

- Use `prototype-first` when a risky assumption needs an experiment.
- Use `doubt-early` when a decision needs independent challenge.

## Compatibility Notes

Current assumptions:

- `skills/` is the canonical source.
- This README names canonical skills only.
- `hooks/session-start` injects `using-my-skills` for Claude-style plugin sessions.
- `.opencode/plugins/index.js` is the shared OpenCode and Kilo V2 plugin
  entrypoint. It only injects `using-my-skills` for plugin sessions. It does not
  install skills.

Keep the physical structure flat and express relationships through this map,
frontmatter, related-skill sections, and workflow maps inside skill files.
