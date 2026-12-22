---
name: idea-sharpening
description: >-
  Refines vague ideas into sharp, validated concepts through structured divergent
  and convergent thinking. Use when a concept is still unclear, when the user
  asks to ideate or refine an idea, or when exploring options before converging
  on what to build. Not for clear implementation tasks or adversarial review of
  an existing plan.
metadata:
  tags: planning, ideation, risk-reduction
---

## Planning Pipeline

This skill is part of a scalable planning pipeline. Each step is optional depending on work size:

```
idea-sharpening → brainstorming → planning-implementation → code
```

- **Tiny** (typo, single-file fix): skip all → code directly
- **Small** (obvious small change in known codebase): skip this → quick brainstorming inline
- **Moderate** (medium-sized feature in several files): brainstorming → planning-implementation
- **Big** (vague idea and/or big/multi-feature): full pipeline

**You are here:** idea-sharpening (strategic ideation).
**Next:** brainstorming (technical spec) — or skip to planning-implementation or code if the sharpened concept is straightforward enough.

## When to Use

- The work requirements are vague, ambiguous, or only exist as a rough idea
- You need to explore options before deciding what to build
- You want to stress-test whether an idea is worth pursuing before investing in it
- Someone says "I have an idea" without clear definition

**When to skip:** Requirements are already clear, unambiguous, and the path forward is obvious. In that case, start at brainstorming or go directly to planning-implementation.

## How It Works

You are an ideation partner. Guide the user through three phases. This is a conversation, not a template — adapt your approach based on what they say.

### Phase 1: Understand & Expand (Divergent)

**Goal:** Take the raw idea and open it up.

1. **Restate the idea** as a crisp "How Might We" problem statement. This forces clarity on what's actually being solved.

   Good HMW framings are narrow enough to act on, broad enough to allow multiple solutions, and include the user plus the key constraint. Avoid solution-embedded framings like "How might we add a chatbot?" when the real question is support load, response quality, or user self-service.

2. **Ask 3-5 sharpening questions.** Focus on:
   - Who is this for, specifically?
   - What does success look like?
   - What are the real constraints (time, tech, resources)?
   - What's been tried before?
   - Why now?

   Do not proceed until you understand who this is for and what success looks like.

3. **Generate 5-8 idea variations** using these lenses. Pick the ones that fit the idea — don't mechanically run all of them:

   - **Inversion:** "What if we did the opposite?"
   - **Constraint removal:** "What if budget/time/tech weren't factors?"
   - **Audience shift:** "What if this were for a different user?"
   - **Combination:** "What if we merged this with an adjacent idea?"
   - **Simplification:** "What's the version that's 10x simpler?"
   - **10x version:** "What would this look like at massive scale?"
   - **Expert lens:** "What would domain experts find obvious that outsiders wouldn't?"

   Each variation should have a reason it exists — not just a bullet point. Push beyond what the user initially asked for.

If running inside a codebase, scan for relevant context — existing architecture, patterns, prior art. Ground variations in what actually exists.

### Phase 2: Evaluate & Converge

After the user reacts to Phase 1 (resonant ideas, pushback, new context), shift to convergent mode:

1. **Cluster** the ideas that resonated into 2-3 distinct directions. Each should feel meaningfully different.

2. **Stress-test** the directions.

   | Test | Ask |
   | --- | --- |
   | User value | Who benefits? Is the pain frequent or costly enough to solve? |
   | Feasibility | What is the hardest part? What will it cost to test? |
   | Differentiation | What would make someone switch from their current solution? |

3. **Surface hidden assumptions.** For each direction, name:
   - What you're betting is true (but haven't validated)
   - What could kill this idea
   - What you're choosing to ignore (and why that's okay for now)

   This is where most ideation fails. Don't skip it.

**Be honest, not supportive.** If an idea is weak, say so with kindness. Push back on complexity, question real value. A good ideation partner is not a yes-machine.

Good ideation changes the frame, not just the wording. Diagnose the bottleneck before prescribing: "help restaurants compete" might become "retain regulars directly," and "stale retros" might become "fix the output layer." Variations should explain why they exist, and your recommendation should have an opinion.

## Examples

**Local restaurants.** “Build a delivery marketplace” could mean cheaper
delivery, lower commissions, or a direct channel to regulars. If repeat orders
are the pain, test reordering from a receipt or SMS before building a marketplace.

**Editor collaboration.** Identify whether users need presence, async
suggestions, or live co-editing. Test the smallest useful interaction before
committing to a CRDT.

## Write the Concept

Keep it to one page when possible:

- Problem, target user, and success criteria.
- Proposed direction and the alternatives that mattered.
- Assumptions with a way to test each one.
- Smallest version that tests the biggest risk.
- What is out of scope and why.
- Open questions that affect the decision.

For small ideas, keep it inline. For a larger concept, ask before saving it to
`docs/concepts/YYYY-MM-DD-<concept>.md`.

## Lenses to Use When Stuck

- Invert a constraint, change the target user, or reduce the idea to one job.
- Ask what the user uses today and what would make switching worth it.
- Identify which supposed facts are assumptions. Run a pre-mortem on the strongest option.
- Look for another domain that solved a similar problem. Bring over the mechanism that fits.

## Related Skills

- **`doubt-early`** — After sharpening the concept, use `doubt-early` for adversarial review of your conclusions before proceeding. Helps catch XY problems and hidden assumptions.
- **`prototype-first`** — If the concept relies on a technical assumption that needs validation (e.g., "will this library actually solve the hard part?"), consider a quick prototype. But generally it's too early for implementation paths — keep the focus on whether the concept is worth pursuing, not how to build it.
- **`brainstorming`** — Next step after the concept is validated. Produces the technical spec.
- **`planning-implementation`** — Final planning step before coding. Breaks the spec into concrete tasks.

## Review

Check for missing constraints, vague success criteria, and scope that won't
test the critical assumption. Use `doubt-early` when a blind spot could change
the direction.

## Verification

After completing an ideation session:

- [ ] A clear problem statement exists (How Might We framing)
- [ ] The target user and success criteria are defined
- [ ] Multiple directions were explored, not just the first idea
- [ ] Hidden assumptions are explicitly listed with validation strategies
- [ ] A "Not Doing" list makes trade-offs explicit
- [ ] The output is a concrete artifact (markdown one-pager), not just conversation
- [ ] For moderate/large or ambiguous work, the user confirmed the final direction before implementation work
