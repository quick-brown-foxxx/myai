---
name: manual-interacting-with-claude-code-via-cli
description: >-
  Use when running or testing Claude Code through the claude CLI. Covers print mode, settings isolation, permissions, and proof that a tool, agent, skill, or plugin actually ran.
license: MIT
metadata:
  focus: claude-code-cli-verification
  tags: testing, verification, operations
---

# Claude Code CLI

Checked command syntax against installed Claude Code 2.1.304.
Start with `type -a claude`, `claude --version`, and `claude --help`.
Use the user command for helper runs or user-specific repros. Compare the direct
binary when a wrapper may change behavior.
[CLI reference](https://code.claude.com/docs/en/cli-reference)

## Run and Inspect

From a trusted working directory:

```bash
claude -p --permission-prompts none --output-format stream-json --verbose < prompt.txt
```

Print mode with `--permission-prompts none` denies actions that would need a
prompt. Actions already allowed by the permission mode or rules can still run.
Use `--tools` to limit available built-in tools.

| To check | Use |
| --- | --- |
| Resume | Keep a session ID for `--resume`. Use `--no-session-persistence` for one-shot print runs. |
| Background runs | Start with `claude --bg`. Use the printed ID with `claude logs`, `claude attach`, or `claude stop`. Check their help. |
| Hooks and child messages | Inspect print stream JSON with `--include-hook-events` or `--forward-subagent-text`, respectively. |
| Tool execution | Ask for a known read or other harmless action and check the actual result. |

## Isolate the Right Layers

- Use a disposable working directory and config for harness tests. Settings merge.
  Use `--setting-sources` to select scopes, `--settings` for explicit settings, and
  `--strict-mcp-config` with `--mcp-config` to control MCP. Managed settings can still apply.
  Print mode can silently ignore invalid settings. Verify the setting takes effect.
- `--restricted` drops normal user, project, and local settings and restricts
  file and command access. Use it for controlled evaluations when those restrictions
  fit the test. `--bare` also changes hooks, context loading, and auth.
  It skips OAuth/keychain reads and still allows explicit skill resolution.
- Test one target component. Use `--plugin-dir` for a local plugin and
  `--agent` or `--agents` for an agent under test. Avoid modes that suppress
  the feature being tested. Use a disposable repo or worktree for edits.
- Inspect events or logs for discovery, execution, and results. Report the
  binary/version, config layers, relevant output, and any auth or permission
  blocker. Redact prompts, logs, and tool results where they contain secrets.
