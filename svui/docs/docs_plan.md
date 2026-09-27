# Documentation Plan

This document describes the planned structure for developer-facing documentation. The approach follows Diátaxis — content is organized by the reader's need, not by file type.

## Reference (complete)

Technical descriptions of types, schemas, and APIs. These are the source of truth for data shapes crossing system boundaries.

| File | Status |
|------|--------|
| `reference/api-types.md` | Written |
| `reference/api-category-types.md` | Written |
| `reference/telemetry-types.md` | Written |
| `reference/controller-config-schema.md` | Written |
| `reference/robot-model-types.md` | Written |
| `reference/server-api.md` | Written |
| `reference/store-apis.md` | Written |
| `reference/error-codes.md` | Written |
| `reference/pyodide-protocol.md` | Written |
| `reference/interval-config.md` | Written |

## Architecture (complete)

System design, architectural decisions, and component interactions.

| File | Topic | Status |
|------|-------|--------|
| `architecture/architecture.md` | System architecture, layer responsibilities, data flow | ✅ Written |
| `architecture/state-management.md` | Store hierarchy, Svelte 5 runes, reactivity model | ✅ Written |
| `architecture/state-machines.md` | Formal state diagrams for Jog, connection, EtherCAT, master timeout | ✅ Written |
| `architecture/3d-visualization-pipeline.md` | Three.js render loop, part mesh mapping, resource disposal | ✅ Written |
| `architecture/api-routing-architecture.md` | SvelteKit proxy, request queue, POST-GET polling, security | ✅ Written |
| `architecture/service-architecture.md` | Service layer patterns, inventory, store integration, known issues | ✅ Written |
| `architecture/robot-model-system.md` | Robot model components, loading, position updating, extensions | ✅ Written |
| `architecture/logging-architecture.md` | Centralized logging system, message classification, UI integration | ✅ Written |

## Explanation

| File | Topic | Status |
|------|-------|--------|
| `v1.0/industrial-hmi-comparison.md` | Compare Adeeb `svui` with industrial HMI and automation platforms; define integration boundaries | Written |

## Tutorials (planned)

Onboarding lessons for new developers joining the project.

| File | Topic |
|------|-------|
| `tutorials/01-getting-started.md` | Development environment setup |
| `tutorials/02-trace-a-command.md` | Follow a jog command from UI to backend and back |

## How-To Guides (planned)

Task-focused directions for common development work.

| File | Topic |
|------|-------|
| `howto/add-api-endpoint.md` | Add a new endpoint to ServerApi and wire it through a service |
| `howto/add-robot-model.md` | Implement a new RobotModel and register it in RobotLoader |
| `howto/add-config-entity.md` | Add a new entity type to the controller configuration |
| `howto/debug-telemetry.md` | Investigate stale or missing position updates |

## Preserved

Existing design notes in `docs/architecture/` and `docs/impl_details/` are kept as-is. They contain historical context but are not maintained going forward.
