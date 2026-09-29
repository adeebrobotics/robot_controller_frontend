# SVUI v0.3.0-alpha Release Plan & Architecture Roadmap

**Release Target:** ~15th October 2026 (1 Working Week Sprint)  
**Target Milestone:** `v0.3.0-alpha`  
**Workspace:** `/data/web/Omar/robot_controller_frontend`  
**Branch:** `pre/v3a` $\rightarrow$ `release/v0.3.0-alpha`  
**Author:** Adeeb Robotics Engineering Team  

---

## 1. Executive Summary

The **v0.3.0-alpha** release represents a pivotal stabilization and feature milestone for the Adeeb Robot Controller UI (SVUI). With approximately one working week remaining before the target freeze on **October 15th, 2026**, this release focuses strictly on eliminating critical workflow blockers, establishing a robust configuration lifecycle, unifying the API contract, and guaranteeing rock-solid operational support for both the **Adeeb-D1000Z (Delta)** and **KUKA LBR iiwa 14 R820 (7-axis serial)** robot models.

In addition to the core required deliverables, this release document provides architectural blueprints and progressive implementation paths for four high-impact extra features:
1. Fast Server-Sent Events (SSE) telemetry streaming.
2. Docking and undocking UI component architecture.
3. 1:1 CANopen (CiA 402) drive state machine alignment in the UI.
4. Comprehensive test suite stabilization (fixing diagnostics) and Playwright end-to-end (E2E) testing.

---

## 2. Release Scope Matrix

| Area | Feature / Task | Priority | Status | Target Delivery |
| :--- | :--- | :---: | :---: | :---: |
| **Core 1** | **Config Loading, Saving & Reset Workflow**<br>Add `load_config`, specify reset semantics (in-memory, disk reload, factory default), atomic save. | **P0** | Design Ready | Days 1–2 |
| **Core 2** | **Settings Panel & Global UI Alignment**<br>Fix config dropdown, active file indicator, dirty state tracking, and reactive sync with 3D scene & Jog panel. | **P0** | Design Ready | Days 2–3 |
| **Core 3** | **API Cleanup, Streamlining & Testing Standards**<br>Decouple RPC commands from REST queries, standardize `MotnErr` error codes, add MSW boundary tests and deterministic polling suites. | **P0** | In Progress | Days 3–4 |
| **Core 4** | **KUKA 7-Axis & Delta Robot Stabilization**<br>Fix KUKA 6 vs 7 DH links in config, supply `kuka_config.yml`, verify 7-axis joint & Cartesian world jog, dynamic limits. | **P0** | In Progress | Days 4–5 |
| **Extra 1** | **SSE / Fast Telemetry API (20–50 Hz)**<br>Push-based telemetry stream replacing 5 Hz HTTP polling for smooth 3D rendering. | **P1** | Architecture Ready | Stretch / Post-Freeze |
| **Extra 2** | **UI Component Docking & Undocking**<br>Detachable sidebar panels into floating overlays or multi-pane views. | **P2** | Architecture Ready | Stretch / Post-Freeze |
| **Extra 3** | **CANopen CiA 402 State Machine Alignment**<br>Expose 8 canonical drive states and standard transitions in UI instead of boolean `servo_on`. | **P1** | Architecture Ready | Stretch / Days 4–5 |
| **Extra 4** | **Automated Tests & Two-Tier Playwright E2E Suite**<br>Resolve 19 `svelte-check` errors, implement MSW API handlers, configure Playwright route mocking (Tier 1) and live dummy backend E2E (Tier 2). | **P1** | Infrastructure Ready | Days 4–5 |

---

## 3. Planning Document Suite

This release specification is organized into dedicated, deep-dive modules:

1. [**01. Config File Workflow & API Architecture**](./01-config-workflow-and-api.md)  
   Complete specification of the configuration lifecycle: backend endpoints (`/load_config`, `/save_config`, `/get_config_files`), resolution of "Reset" tiers, atomic file persistence, entity indexing, and store state synchronization.

2. [**02. Settings Panel & UI Alignment**](./02-settings-panel-and-ui-alignment.md)  
   Resolution of existing UX disconnects in `Settings.svelte` and `ConfigManager.svelte`. File selection handling, dirty state detection, and seamless live synchronization with the 3D visualizer and Jog panel.

3. [**03. API Architecture Evaluation, Standards Alignment & Discrepancy Audit**](./03-api-streamlining-and-standards.md)  
   Comprehensive evaluation of the SVUI API: industry standards alignment (safety/E-Stop preemption, monotonic command tokens, CiA 402 drive state machine), `docs/api` vs code discrepancy audit, and resolving critical service/store defects (`BaseService.isSuccessful` bug, cache conflicts, and backend-panic busy loops).

4. [**04. Robot Models: KUKA 7-Axis & Delta Kinematics**](./04-robot-models-kuka-and-delta.md)  
   In-depth verification of the Delta (`Adeeb-D1000Z`) and KUKA (`KUKA-LBR-iiwa-14-R820`) models. Correcting DH parameter link counts, supplying dedicated configuration files, multi-axis jog validation, and Three.js 3D rendering integrity.

5. [**05. Extras & Advanced Architecture Roadmap**](./05-extras-and-future-roadmap.md)  
   Detailed technical designs for the four stretch goals: SSE Telemetry pipeline, Sidebar Docking/Undocking, CiA 402 drive state machine mapping, and the comprehensive Two-Tier Playwright E2E testing framework (route mocking for PRs, compiled dummy backend for release gating).

6. [**06. Sprint Schedule & Release Backlog**](./06-sprint-backlog-and-schedule.md)  
   Actionable 5-day engineering schedule leading up to October 15th, work breakdown by developer/role, risk register, and the final Definition of Done (DoD) checklist.

---

## 4. Definition of Done (DoD) for v0.3.0-alpha

To ensure quality and prevent regressions, the release will be approved only when the following criteria are met:

1. **Zero Svelte-Check Diagnostics:** `pnpm check` completes with `0 errors` and `0 warnings`.
2. **100% Test Suite Green:** `pnpm vitest run` passes all existing and newly written unit/integration tests.
3. **Verified Production Build:** `pnpm build` completes without bundler warnings or chunk generation failures.
4. **Dual Robot Verification:** Both `Adeeb-D1000Z` and `KUKA-LBR-iiwa-14-R820` can be loaded from config, jogged in joint and world coordinates, and visualized in the 3D viewport without console errors.
5. **Config Workflow Complete:** Users can switch configuration files from the Settings dropdown, save edits to the active file, Save As a new file, and revert in-memory edits cleanly.
