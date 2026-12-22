---
name: ci-cd-and-automation
description: Automates CI/CD pipeline setup. Use when setting up or modifying build and deployment pipelines. Use when you need to automate quality gates, configure test runners in CI, or establish deployment strategies.
metadata:
  tags: domain, automation, release, operations
---

# CI/CD and Automation

Keep workflow YAML short. A job that calls a Python script is easier to run
locally than a large shell script embedded in YAML.

## CI Checks

| Concern | Default |
| --- | --- |
| Quality gates | Use the repo's lint, type, test, and build commands. Require the relevant checks before merge. |
| Reproducible runs | Use the declared runtime and package manager with a frozen lockfile. Cache the package store unless installed dependencies are a verified cache. |
| Test environment | Use isolated services and test credentials. Keep production credentials out of verification jobs and untrusted PR runs. |
| Changes to CI | Keep config in version control. Submit automated dependency updates as reviewable changes. |

When CI fails, inspect the failing run and its artifacts. Reproduce the command
and environment when practical, fix the cause, and rerun the affected checks.
Keep logs free of secrets.

## Deploy and Verify

```text
Build the artifact
  -> preview or stage when it can catch real failures
  -> promote the same artifact when environments allow
  -> verify the deployed version and a real user path
```

Prefer small releases. For risky changes, choose rollout signals and stop
conditions before deployment. Give temporary flags an owner and a removal plan.

**Rollback.** Name the last good artifact and how to restore it. Check migration
compatibility because rolling back code leaves database changes in place.

For sync, packaging, tags, or publishing, use `release-automation-small-repos`.
