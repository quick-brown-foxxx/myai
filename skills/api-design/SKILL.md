---
name: api-design
description: >-
  Use when designing or changing a public API, protocol, or module interface. Preserve compatibility and route contract, validation, and ownership decisions.
metadata:
  tags: domain, architecture, boundaries
---

# API and Interface Design

Clients can come to depend on any behavior they observe. Check actual callers
before changing response shape, ordering, defaults, or error behavior.
Prefer compatible extensions. If a break is necessary, name the affected
clients and how they migrate.

Keep error semantics consistent. Map expected domain failures to protocol
responses at the edge and distinguish them from bugs. Validate data at trust
boundaries and keep internal contracts typed. Share wire shapes across
applications and keep domain and persistence models private.

## Routes

| Decision | Skill |
| --- | --- |
| Contract owner, runtime schemas, OpenAPI, generated clients | `api-contracts` |
| Layering, use cases, transaction ownership | `building-backends` |
| Module and deployment boundaries | `architecting-changes` |
| Auth and external inputs | `security-and-hardening` |
