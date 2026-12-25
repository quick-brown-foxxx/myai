## todo

- doubt-early
  - related to prototype-first: when AI should consider prototyping, sometimes (not always) it's within XY problem on the wrong execution path
  - relation between prototype-first and doubt-early, what is the order?
  - pick [Confusion Management](.tmp/addy-agent-skills/skills/context-engineering/SKILL.md) section somewhere. but rewrite to "escalate"/"spawn subagent to think and document" wording instead of "stop and ask"

- in skill for spawning subagents MAYBE add prompting rules from [context-management skill](.tmp/addy-agent-skills/skills/context-engineering/SKILL.md)

- enroll own or merge:
  - merge `browser-testing-with-devtools` from addy with POLZA's skill
  - merge addy's `frontend-ui-engineering` with my nextjs template/skills

- copy from wikipedia and put in all proper places: offensive programming instead of defensive

- later: decouple skills from main workflow, make them complementary but skills should be useful even without workflow. For cases when a system already has own workflow (GasTown)

- "**Announce at start:** using `skill-name` to do XXX" form superpowers is nice pattern, will copy it

- subagents dispatching skills: list relevant/useful skills for the task in prompt of a subagent
  - reviewer subagents should use relevant architecting/test-strategy and so on skills

- later new collections to .tmp/:
  - <https://hub.mos.ru/auroraos/ai/skills>
  - <https://github.com/anomalyco/opencode/tree/dev/.opencode/skills/improve-codebase-architecture>
  - <https://github.com/GoogleChrome/modern-web-guidance-src>

- run over all borrowed skills to check if we can enrich them with our PHILOSOPHY or practices
- ensure all our skills are consistent
- "let's imagine it already failed. why?" pattern in planning/brainstorming skills

- Discuss which IaC and deployment patterns belong in `ci-cd-and-automation`.
- Research current host subagent lifecycles, context, isolation, and review before writing replacement guidance.
