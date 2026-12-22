---
name: manual-interacting-with-opencode-via-cli
description: >-
  Use when running or testing OpenCode through the opencode CLI. Covers V2 run and model discovery, standalone isolation, provider wiring, and proof of plugin or tool use.
license: MIT
metadata:
  focus: opencode-cli-verification
  tags: testing, verification, operations
---

# OpenCode CLI

Checked command syntax against installed OpenCode 2.4.3.
Run `type -a opencode`, `opencode --version`, `opencode run --help`, and
`opencode models --help`. Keep the user's wrapper and server for helper runs
and user-specific repros. Compare the raw binary when testing OpenCode itself.
[V2 migration guide](https://opencode.ai/docs/migrate-v1)
[Config reference](https://opencode.ai/docs/config)

## Run and Inspect

```bash
cd "$workspace"
opencode models
opencode run --archived --format json --model "$model_id" \
  "Read the named fixture and report its marker."
```

Run from the target directory. In 2.4.3, `run` has no `--dir` flag,
`models` takes no provider argument, and `--model provider/model#variant`
can select a variant.

| Question | Evidence |
| --- | --- |
| Is the model discoverable? | `models` lists it. |
| Does it work? | `run` resolves the model, authenticates to the provider, and produces a response. |
| Did the tool execute? | The JSON output contains the actual tool call result. Event names can differ across versions. |

`--standalone` starts a private server. Use `--print-logs` with it to inspect
server logs. `--archived` hides the new session from normal lists without
isolating it.

## Isolate the Right Layers

- Use a disposable project and temporary XDG config, data, state, and cache
  directories for clean tests. A private server by itself still reads config.
  Use `opencode debug paths` and `opencode debug config` to check sources.
  Control other inherited skill or settings paths if the test depends on them.
- Keep needed credentials scoped to the run. Use the same config and workspace
  for model discovery and the runtime check. Vary one provider setting at a time.
- For plugin tests, put only the target entrypoint under `.opencode/plugins/`
  or configure it under V2 `plugins`. Check V2 plugin setup, then trigger
  observable behavior. V1 entrypoints alone don't prove V2 compatibility.
- For CI, pin the CLI and bootstrap config and auth explicitly. Leave broad
  auto-approval off unless the test needs it and the environment permits it.
- Report version, server mode, config sources, and the observed result.
  Distinguish discovery, provider wiring, auth, and tool execution failures.
