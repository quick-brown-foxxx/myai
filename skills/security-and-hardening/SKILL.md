---
name: security-and-hardening
description: >-
  Use when deciding security defaults for local, staging, or production environments,
  reviewing a change to a deployed trust boundary, or triaging dependency alerts
  against runtime, build, and CI exposure.
metadata:
  tags: domain, hardening, boundaries
---

# Security and Hardening

Use this to decide which safeguards apply to an environment, which boundary
changes need review, and how to prioritize dependency alerts. Use
`engineering-principles` for coding defaults.

## Decide Which Environment Rules Apply

| Environment | Default |
| --- | --- |
| Production | Fail closed. Verify controls in the deployed environment. |
| Public or production-like staging | Apply production safeguards if staging uses sensitive data, shares production services, or serves as proof of production security. |
| Isolated local development | Put shortcuts behind explicit dev settings and verify they cannot become deployed defaults. Use test data and credentials. |

**Example.** A staging site uses test accounts but reads from a shared
production service. Its label does not reduce the impact of a bad permission.
Keep production access controls and review the service connection. An isolated
local setup with fake data and no shared services can use a scoped dev shortcut.

## Flag Changes to Trust Boundaries

Call out who gains access, what data crosses the boundary, and what happens
when access is denied. Review changes that widen permissions, expose a service
to a new caller, or put sensitive data into a new integration or store.

Verify both allowed and denied behavior in isolation. For a denied write,
inspect the resulting state as well as the response. Use `api-contracts` for wire
validation and `building-backends` for where authorization and state changes
belong.

## Triage Dependency Alerts

```text
Alert -> check where the package runs
      -> check whether the affected code and conditions apply
      -> fix, mitigate, or defer with a reason and review date
```

Check runtime, build, and CI exposure. A dev-only label does not tell you what
a package can access during a build. Prefer a scoped update or patch for a
reachable issue. Record the evidence, mitigation, and review date if you defer.

**Example.** A high-severity advisory concerns an optional parser that the app
and build never load. A lower-severity advisory affects a package that actually
runs in CI on inputs the job accepts. Check both paths and their permissions.
The active CI exposure can warrant fixing first. Document why the parser
advisory was deferred and when to revisit it.
