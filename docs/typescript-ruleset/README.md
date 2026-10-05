# TypeScript Strict Ruleset — Copy-Paste + Adjustment Guide

> **Status:** Staged for review in `myai/docs`. Promote to `coding_rules_ts`
> (mirroring `coding_rules_python`'s `rules/` + `templates/`) after review.
>
> Derived from the research in `../typescript-strict-ruleset-research.md`. Every
> default maps to an executed experiment (E1–E8); see that document for evidence.

## What this is

An opinionated, "just works" ESLint 9 flat config + strict `tsconfig` for modern
TypeScript applications. It keeps only rules that catch **real bugs or real
maintenance problems** and deliberately does **not** surface cosmetic concerns to
the developer (or an AI agent) as errors. Formatting, import order, and unused
imports are handled by Prettier and a pre-commit hook instead.

Everything is cross-platform (Linux / macOS / Windows) — no POSIX-only shell.

```text
templates/
├── eslint.config.ts        the ruleset
├── tsconfig.base.json      strict compiler floor
├── tsconfig.json           single project config (default)
├── reset.d.ts              ts-reset safety-only subset
├── .prettierrc             formatting + organize-imports
├── .prettierignore
├── .gitattributes          LF normalization for Windows
├── .husky/pre-commit       lint-staged (autofix cosmetic rules)
└── package.scripts.json    scripts + lint-staged + cadence
```

## Adopt it

Copy the templates into the project root (use your shell or a small Node script):

```text
eslint.config.ts  tsconfig.base.json  tsconfig.json  .prettierrc
.prettierignore   .gitignore          .gitattributes  .husky/pre-commit
reset.d.ts -> src/reset.d.ts
```

Merge `package.scripts.json` (scripts + `lint-staged`) into `package.json`, then
install. Keep the install on a single line so it works in cmd/PowerShell too:

```bash
pnpm add -D eslint@^9 @eslint/js@^9 typescript-eslint@^8 typescript@~6.0 jiti eslint-config-prettier prettier prettier-plugin-organize-imports @vitest/eslint-plugin @total-typescript/ts-reset vitest @types/node husky lint-staged
pnpm install
pnpm approve-builds --all
pnpm exec husky
```

Run `pnpm exec husky` once to wire the copied `.husky/pre-commit` (the root
`prepare` script also does this on a clean `pnpm install`, but running it
explicitly is reliable on first adoption). Do **not** run `husky init` — it
overwrites the hook with its default.

Then: `pnpm typecheck && pnpm lint && pnpm format && pnpm test`.

## Composition rules (do not break these)

1. **Spread whole preset arrays.** `...tseslint.configs.strictTypeChecked`, never
   `configs.strictTypeChecked[1].rules`. Index `[1]` is the `eslint-recommended`
   shim; the rules live at `[2]`. Correct form enables 137 rules, buggy form 47
   (91 typed rules silently dead).
2. **`strictTypeChecked` is the base, not `strict`.** Superset; covers the
   async/unsafe family. `stylisticTypeChecked` is intentionally not used.
3. **`defineConfig` from `eslint/config`.** `tseslint.config` is deprecated.
4. **Prettier last.** `eslint-config-prettier` disables all formatting rules.
5. **One owner per concern.** ESLint owns bug rules; Prettier + the hook own
   formatting and imports; `tsc` owns the type gate.

## What is intentionally NOT enforced

These are dropped because they cost developer/agent time without catching bugs.
Autofixable ones run in the pre-commit hook instead.

| Dropped from checks | Why | Where it lives now |
| --- | --- | --- |
| `import/order`, `import/first`, `import/newline-after-import` | Pure cosmetics; agents hand-edit instead of `--fix` | `prettier-plugin-organize-imports` in `prettier --write` |
| unused imports (dedicated `unused-imports/*` rule) | Cosmetic; autofixable | `prettier-plugin-organize-imports` in the hook. Note: kept `no-unused-vars` also reports an unused import while editing; the hook clears it |
| `import/no-unresolved` + `eslint-plugin-import` + resolver | Redundant with `tsc` (TS2307); extra deps | dropped entirely |
| whole `stylisticTypeChecked` layer | Suggestions with near-zero bug value | dropped |
| `no-confusing-void-expression` | Low value, noisy | dropped |
| `explicit-function-return-type` | High edit volume, weak value for apps | **library overlay only** (see below) |

Kept despite being stylistic-looking, because they catch real problems:
`consistent-type-imports` + `no-import-type-side-effects` (required by
`verbatimModuleSyntax`; TS1484 otherwise), `consistent-type-assertions`,
`no-deprecated`, `no-unused-vars`.

## What the base preset misses (why the deltas exist)

`strictTypeChecked` is correctness-first and omits high-signal opinionated rules.
Our deltas add:

| Delta | Bug family |
| --- | --- |
| `consistent-type-imports` + `no-import-type-side-effects` | `verbatimModuleSyntax` correctness |
| `consistent-type-assertions` | Angle-bracket assertion confusion |
| `switch-exhaustiveness-check` | Union drift / missing cases |
| `strict-boolean-expressions` | Empty-string/0/null treated as false |
| `no-restricted-types` (`object`) | Shapes that say nothing |
| `eqeqeq` | Coercion bugs |
| `no-console` (allow warn/error) | Debug leakage |

## Library overlay (published packages)

Applications use the defaults. For a published library, uncomment the
`explicit-function-return-type` block in `eslint.config.ts` (it is marked) so
public API return types are explicit. Optionally add `consistent-type-exports`
and `explicit-module-boundary-types`.

## Adjustment guide

### By project kind

| Situation | Adjust |
| --- | --- |
| **Library / published package** | Enable the library overlay above |
| **Application** | Current defaults |
| **React / Next** | Owned by `setting-up-react-projects`; add `react-hooks`, tune `no-misused-promises` `checksVoidReturn.attributes:false` |
| **Untyped third-party lib at the edge** | Scope-relax `no-unsafe-*` for the wrapper module, or write a typed wrapper/stub. Never blanket-disable |
| **Vendored/generated UI code** | Add a `files:` scope relaxing type+style rules for that directory |
| **CLI entrypoint** | Scope-relax/allow `no-console` in the bin entry |
| **Node-only app** | In `tsconfig.json`: `types: ["node"]`, `lib: ["ESNext"]` (drop DOM) |
| **Browser-only app** | In `tsconfig.json`: `types: []`, `lib: ["ESNext", "DOM", "DOM.Iterable"]` |

### By rule, when it is too loud

Prefer **per-rule options**, then a **named `files:` scope**, then a **targeted**
`// eslint-disable-next-line <rule> -- reason`. Prefer not to disable a rule for
the whole repo, but a config-level override is an accepted last-resort escape
hatch (we do it for `no-confusing-void-expression` ourselves).

Documented options:

| Rule | Lever |
| --- | --- |
| `strict-boolean-expressions` | Already nullable-tolerant. To allow non-null strings/numbers, set `allowString/Number: true` (nullable cases still caught) |
| `switch-exhaustiveness-check` | `{ considerDefaultExhaustiveForUnions: true }` |
| `eqeqeq` | `{ null: 'ignore' }` for the `x == null` idiom |
| `consistent-type-assertions` | `{ objectLiteralTypeAssertions: 'never' }` for stricter literal casts |
| `no-deprecated` | Relax to `warn` or scope out when legacy deps flood it |

## Test zone

Tests keep the typed async/module core and relax only fixture/mock-hostile rules.
See the `files:` blocks in `eslint.config.ts`. Key facts:

- `unbound-method` is a **non-configurable** false positive under Vitest matchers
  (`expect(obj.method).toHaveBeenCalled()`) → off in tests only.
- Preserved in tests: `no-floating-promises`, `no-misused-promises`,
  `await-thenable`, `consistent-type-imports`, `no-unsafe-call`,
  `no-unsafe-return`.
- `@vitest/eslint-plugin` (not the stale `eslint-plugin-vitest`).
- Do **not** use `vitest/globals` (leaks `describe`/`it` into app source); use
  explicit `import { describe, it, expect } from 'vitest'`.
- `@ts-expect-error` in type-level tests is allowed (with a description).

## tsconfig strategy

**Default: a single `tsconfig.json`** (`include: ["**/*.ts", "**/*.tsx"]`,
exclude generated). Rationale: raw `tsc --noEmit` just works, so nobody (human or
agent) has to remember `tsc -p tsconfig.src.json`. `projectService: true` picks
it up with zero root-config noise (measured).

Trade-off: all environments share one `types`/`lib`, so Node and browser globals
can leak into each other. Narrow per project kind (see adjustment table).

**When to split** (only for genuine multi-runtime repos that want leakage
enforcement): a solution root `{ "files": [], "references": [...] }` plus plain
`noEmit` `tsconfig.src/node/test.json`, still `projectService: true`. Never
combine include-all with `references` (TS6305/TS6310). Unreferenced split configs
are invisible to `projectService`.

Other rules: any directory excluded from the lint program must also be
ESLint-ignored and vice versa; include `next-env.d.ts` in every env project if
present, or `process.env` typing diverges.

## Cross-platform

All project commands are portable (npm/pnpm run through the platform shell; `&&`
works on Windows). Rules followed in the templates:

- No `export VAR=`, `rm`, `cp`, `mv`, single-quote quoting, `$VAR`, `$(...)`,
  `sed`/`awk`. Use `cross-env` for env vars, Node `fs` for file ops.
- Prefer Node scripts over shell for anything non-trivial.
- `.gitattributes` normalizes LF; Prettier `endOfLine: "lf"`.
- `jiti` loads the TypeScript ESLint config on all platforms.

## Performance cadence (important)

Typed linting is ~0.37 s per 1k LOC and **not viable as the per-save linter**:
`--cache` only helps a zero-change run; one edited file still pays ~7 s because the
TS program is rebuilt. `tsc --watch` is the incremental type gate.

| Stage | Run | Budget |
| --- | --- | --- |
| Local edit | `tsc --watch` (incremental type gate) + editor ESLint | < 2 s |
| Pre-commit | lint-staged (prettier + `eslint --fix`, typed via `projectService`) | ~7 s |
| CI | full typed `eslint` + `pnpm check` | seconds/minutes |

The ruleset is the same everywhere; only the invocation changes. The shipped
`eslint` is always typed (`projectService: true`), so it is ~7 s/edit on a
40k-LOC repo — run it at commit, not on every save. Typed lint never replaces
`tsc`; running both per edit is double work.

## ts-reset

Only the safety-only subset (see `reset.d.ts`). The full preset is unsound:
`filter(Boolean)` suppresses real type errors and literal widening removes
genuine `TS2345`s. The subset only turns `any`→`unknown` at `JSON.parse`,
`fetch`, `Promise.catch`, `new Map()`, `Array.isArray`.

Consequence: at a `JSON.parse` boundary, ESLint `no-unsafe-assignment` will **not**
fire (the value is already `unknown`); the `tsc` type error (`TS2322`) or a runtime
validator is what catches misuse. Without ts-reset, `no-unsafe-assignment` would
fire on the `any`.

## Custom project rules (planned)

Two structural rules belong in a small maintained local plugin in
`coding_rules_ts`, not in this portable config:

1. **`no-process-env-in-src`** — raw `process.env` forbidden in application
   source; all access goes through a validated config module. Default allowlist
   `NODE_ENV`. (Proven in both baseline repos.)
2. **Layer-boundary imports** — forbid importing presentation/adapters from the
   domain core; declared per project.

Express one-off bans with `no-restricted-imports` / `no-restricted-types`
instead of writing a rule.

## Known interactions / gotchas

- `verbatimModuleSyntax` + explicit `.ts` imports + `allowImportingTsExtensions`
  are compatible.
- `consistent-type-imports --fix` output is not Prettier-clean → the hook runs
  `eslint --fix` then `prettier --write` (`lint:fix` does the same).
- `no-unnecessary-condition` is **aligned** with `noUncheckedIndexedAccess` (not
  opposed) — keep both.
- `object` → `Partial<Record<string, unknown>>` (keys are optional), not
  `Record<string, unknown>`.
- oxlint `--type-aware` is ~30× faster but is TS7/typescript-go, rejects
  `baseUrl`, and is not a tsc replacement — opt-in supplement only.

## Provenance

All defaults come from executed experiments E1–E8 recorded in
`../typescript-strict-ruleset-research.md`. Raw experiment reports (temporary):
`/tmp/opencode/ruleset/*/REPORT.md`.
