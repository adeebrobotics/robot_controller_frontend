# Executive Summary

This proposal defines the v1.0 architecture for the Adeeb robot controller stack and its `svui` operator and engineering HMI. It establishes the controller boundary, the command and telemetry planes, the HMI data and service layers, the configuration lifecycle, workcell and visualization domains, scripting and jobs, deployment boundaries, and the decisions that connect them.

The central architectural rule is that the controller remains authoritative for execution, configuration, safety-related state, limits, and physical outcomes. `svui` is a client: it validates early for usability, submits bounded intent, renders controller-reported state, and exposes uncertainty rather than presenting stale or optimistic state as fact.

## Proposal status

**Status:** Accepted target architecture

**Version:** v1.0

**Scope:** Adeeb Controller, controller RPC/API contracts, and the `svui` HMI

**Date:** 2026-09-07

This is a target architecture proposal. “Accepted target” means the design direction is approved for v1.0; it does not imply that every target component is already implemented in the current repository or controller release.

## Scope and non-goals

### In scope

- Controller/HMI boundaries and ownership
- Typed RPC/API contracts and legacy compatibility
- Command identity, lifecycle, cancellation, timeout, and reconnect behavior
- Telemetry acquisition, freshness, sequencing, buffering, and publication
- Domain-scoped HMI stores and service ownership
- Controller-authoritative configuration and coordinated reset
- Workcell, conveyor, fixture, and cycle domains
- 3D visualization and display-kinematics boundaries
- Browser scripting preview and controller-side jobs
- Browser/Tauri deployment and plant integration boundaries

### Not in scope

- The implementation of the controller runtime itself
- A safety certification or safety PLC design
- Plant-wide fleet management
- A full controller configuration schema specification
- A replacement for the implementation roadmap in [`../recommended_steps.md`](../recommended_steps.md)

## Status vocabulary

| Status | Meaning |
| --- | --- |
| **Accepted target** | Approved v1.0 design direction; implementation may still be pending. |
| **Implemented** | Present and verified in the current repository/controller baseline. |
| **Transitional** | Compatibility behavior retained while migrating to the target design. |
| **Deferred** | Deliberately postponed beyond the current scope. |
| **Open** | Requires an explicit product, controller, or safety decision. |

The detailed chapters identify current-baseline behavior where it affects migration. The ADR chapter records the rationale for accepted target decisions.

## Architectural principles

1. The controller is the execution and configuration authority.
2. The physical safety system is independent of both the controller and the HMI.
3. Telemetry observation and command execution are separate planes with shared identity and revision conventions.
4. Services own side effects and orchestration; stores own reactive projections; components render projections and emit intents.
5. High-rate telemetry must not force unnecessary reactive UI work.
6. Structural configuration changes are explicit lifecycle boundaries, not hidden mutations.
7. Compatibility adapters isolate legacy wire semantics at the transport edge.
8. Unknown, stale, degraded, and ambiguous states are visible to operators.

## Reading order

1. [Macro architecture](./01-macro-architecture.md)
2. [Controller RPC/API](./02-rpc-api-architecture.md)
3. [Command lifecycle](./03-command-lifecycle.md) and [telemetry](./04-telemetry-architecture.md)
4. [HMI data layer](./05-hmi-data-layer.md) and [services](./06-service-architecture.md)
5. [Configuration lifecycle](./07-configuration-lifecycle.md) and [workcell domain](./08-workcell-domain.md)
6. [Visualization](./09-visualization-architecture.md) and [scripting/jobs](./10-scripting-and-jobs.md)
7. [Integration and deployment](./11-integration-and-deployment.md)
8. [Architecture decisions](./12-architecture-decisions.md)

## Source-of-truth and compilation

The numbered Markdown chapters are the proposal source of truth. `metadata.yaml` supplies the single document-level PDF metadata. Mermaid diagrams remain in the Markdown chapters; corresponding SVGs under `assets/diagrams/` are generated artifacts prepared before Pandoc is run.
