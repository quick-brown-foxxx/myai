# Skills Philosophy

This document explains how this repository thinks about skills and workflows. It complements `ENGINEERING-PHILOSOPHY.md` and the
installable `engineering-principles` skill instead of duplicating them.

`ENGINEERING-PHILOSOPHY.md` and `engineering-principles` govern engineering
substance: code quality, architecture, testing values, typing, explicitness,
tooling, and project setup.

`SKILLS-PHILOSOPHY.md` governs agent-process structure: how skills are packaged,
discovered, invoked, composed, delegated, and bounded.

## Core Thesis

Skills are reusable capability modules that can be composed into explicit workflows.

```mermaid
flowchart TD
  B[Composable workflows] --> C[Atomic skills]

  B --> B1[Planning, testing, implementation, review, release]
  C --> C1[Focused skill loaded for a concrete need]
```

## Atomic Skills

Atomic skills are self-contained capabilities loaded for a specific task,
domain, decision, or discipline.

Examples:

- `ai-edge-research` for research of AI tools popular among practitioners.
- `engineering-principles` as the foundation before coding-related work.
- `how-to-write-skills` for authoring or refining skills.

Atomic does not mean tiny. It means the skill has one coherent responsibility and
clear trigger conditions.

## Composable Workflows

Composable workflows are short, explicit recipes that sequence several skills for
one coherent unit of work.

Examples:

```text
Planning:
  idea-sharpening -> brainstorming -> planning-implementation

Testing:
  high-level-testing-strategy -> architecting-test-infra
  -> prove an automated case / manual-testing
  -> check behavior evidence

Implementation-verification-fixing loop:
  implement a slice -> verify -> review when useful -> fix
```

These workflows are session-level compositions. They may be used alone or nested
inside a larger session, but they should not silently advance themselves.

## Right-Sized Ceremony

Ceremony scales with task size, ambiguity, risk, and delegation.

```text
Tiny clear task
  -> use the needed atomic skill, very simple workflow

Small known-code task
  -> quick inline plan, implement, verify

Moderate multi-file task
  -> use a normal workflow with checkpoints and intermediate docs

Large ambiguous task
  -> design, plan, implement, review, and verify
```

The goal is not ritual. The goal is to preserve correctness, context, and human
control at the lowest useful cost.

## Verification Invariant

Every workflow inherits the same invariant:

```text
No completion, correctness, fixed, passing, release-ready, or reviewed claim
without fresh evidence appropriate to that claim.
```

Evidence can be automated tests, builds, lint/type checks, manual checks, browser
verification, source citations, inspected diffs, CI logs, or release artifacts.
The type of evidence depends on the claim.

## Glossary

**Skill**: A self-contained capability module (file) loaded for a concrete task,
domain, decision, or discipline.

**Atomic skill**: A skill with one coherent responsibility and clear trigger
conditions.

**Workflow**: An explicit sequence or loop that composes several skills for one
coherent unit of work.

## Writing Style (Settled)

Use rich Markdown with plain language. The layout should show how ideas relate
and let readers find a rule, decision, or next step without reading the whole
file. This is the house style for docs and skills. Keep it when shortening a
file. A short skill may need just a few paragraphs and one well-chosen example.

### Give each form a job

| What the reader needs | Form that fits |
| --- | --- |
| Understand the purpose or why a rule exists | A short paragraph under a heading that names the topic. |
| Find the right action for a situation | A compact table with parallel rows. Keep caveats that need explanation in nearby prose. |
| See sequence, branches, ownership, or data flow | A small map or diagram. Use a fenced text map for terminal readers, or Mermaid when labels and branches benefit from rendering. |
| Perform ordered steps or check a short set of independent items | A numbered list for steps, bullets for peers, or checkboxes for a check the reader will actually run. |
| See how a rule plays out | A concrete example, a short command block, or a before/after pair. |

Start with the task and the rule that matters most. Group the rest by decision,
phase, or boundary. Use **bold** to make a condition or result easy to find and
`backticks` for literal commands, paths, and names. Keep headings shallow.
When a list starts to nest, give the branches their own heading, table, or map.
When table cells grow into paragraphs, move the explanation beside the table.

### Example: make the policy easy to look up

A flat list makes these three environments read like steps to run in order:

> - Fail closed in production.
> - Fail closed in staging if it shares production services.
> - Allow shortcuts locally only when they cannot ship.

Give the reader the decision in one place:

| Environment | Default |
| --- | --- |
| Production | Fail closed. |
| Staging connected to production services | Use production safeguards. |
| Isolated local development | Put shortcuts behind a dev setting that cannot ship. |

Leave the reason or an unusual case in prose. Avoid a table with a single
meaningful row or a diagram that repeats the paragraph next to it.

### Example: show the workflow and the proof

When the order carries meaning, make it visible:

```text
Change ready -> run project checks -> build artifact -> verify installed artifact
                                                          |
                                                          v
                                            release only if it works
```

Add one example that changes how the reader applies the rule. A package that
builds but fails to install has passed the build step and failed release
verification. That example explains what the second check proves.

**Wording.** Say “Install the package in a clean environment.” Avoid “Validate
artifact consumability through target-environment provisioning.” Keep exact
technical terms where they matter and use ordinary words around them.

Good examples already in the repo:

- [API Contracts](skills/api-contracts/SKILL.md#decision) uses a map for routing, a table for contract ownership, and code for concrete schemas.
- [Release Automation](skills/release-automation-small-repos/SKILL.md#recommended-repo-shape) uses a directory tree for file ownership and a flow for artifact production.
- [TypeScript Tooling Baseline](docs/typescript-tooling-baseline.md#evidence-snapshot) puts rationale in sections and comparable results in one table.

When trimming, cut repeated explanations, filler, and generic templates first.
Keep the forms that convey meaning. Use as much structure as the material
needs. A paragraph, list, table, or diagram can each be enough on its own.
