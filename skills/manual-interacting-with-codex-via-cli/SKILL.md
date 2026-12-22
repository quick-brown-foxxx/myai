---
name: manual-interacting-with-codex-via-cli
description: >-
  Use when running or testing Codex through the codex CLI. Covers exec, sandbox and approvals, session and config isolation, and proof of tool or plugin behavior.
license: MIT
metadata:
  focus: codex-cli-verification
  tags: testing, verification, operations
---

# Codex CLI

Checked command syntax against installed Codex CLI 0.173.0.
Start with `type -a codex`, `codex --version`, `codex --help`, and
`codex exec --help`. Keep the user's wrapper and config for helper runs
and user-specific repros.
[CLI reference](https://developers.openai.com/codex/cli/reference)

## Run and Inspect

```bash
codex --ask-for-approval never exec --cd "$workspace" --sandbox read-only \
  --ephemeral --json --output-last-message "$result_file" - < prompt.txt
```

Set the working directory explicitly and put the approval flag before `exec`.
Add `--skip-git-repo-check` only if the isolated workspace needs it.

| Scenario | Adjust the run |
| --- | --- |
| Verify a read | Use `read-only` and inspect the tool result in the JSONL events. |
| Verify a write | Use `workspace-write` and check the resulting file. |
| Resume saved state | Omit `--ephemeral` in the first run, then use `codex exec resume <SESSION_ID>`. |

Network permission is separate. With classic `workspace-write`, use
`-c sandbox_workspace_write.network_access=true` when shell requests need the
network and policy permits them. Check events and actual effects before claiming
that a skill loaded, an MCP server ran, or a file changed.

## Isolate the Right Layers

- For harness tests, use a temporary project and, if needed, a temporary
  `CODEX_HOME` scoped to the child CLI. Preserve only the auth needed for the run.
- `--ignore-user-config` skips the home config and retains the auth location.
  `--ignore-rules` skips execpolicy rule files. Neither switch gives a clean
  project by itself. Check project rules, trust, skills, hooks, and plugin sources.
- Use `--strict-config` when testing a config against this version. Avoid
  persistent `--trust` in disposable tests unless trust is the behavior under test.
- Check command path, version, workspace, config layers, sandbox, approvals,
  and tool evidence. Distinguish missing auth from permission denial or a
  discovery failure. Redact credentials and private tool output.
