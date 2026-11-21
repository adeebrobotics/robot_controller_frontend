# 06. 1-Week Sprint Backlog & Release Schedule

**Target Release Date:** October 15, 2026  
**Duration:** 5 Working Days (Intensive Stabilization Sprint)  
**Milestone:** `v0.3.0-alpha`  
**Workspace:** `/data/web/Omar/robot_controller_frontend`  

---

## 1. Sprint Architecture & Daily Execution Plan

```mermaid
gantt
    title v0.3.0-alpha 5-Day Sprint Schedule (Due Oct 15)
    dateFormat  YYYY-MM-DD
    section Day 1: Config API
    Backend /load_config & atomic save       :a1, 2026-10-09, 1d
    ConfigApi client & store reset tiers     :a2, 2026-10-09, 1d
    section Day 2: Settings & UI
    Settings.svelte file loader & dirty state:b1, 2026-10-10, 1d
    3D viewport & Jog dynamic sync           :b2, 2026-10-10, 1d
    section Day 3: API Standards
    MotionService command executor refactor  :c1, 2026-10-11, 1d
    MotnErr fault code mapping & Server clean:c2, 2026-10-11, 1d
    section Day 4: Robot Models
    Fix KUKA 7-axis DH parameters & config   :d1, 2026-10-12, 1d
    Verify Delta & KUKA joint & world jog    :d2, 2026-10-12, 1d
    section Day 5: Test & Signoff
    Clear 19 svelte-check errors             :e1, 2026-10-13, 1d
    Playwright E2E flows & Production build  :e2, 2026-10-13, 1d
```

---

## 2. Day-by-Day Task Breakdown

### Day 1: Configuration Engine & Backend Contract (P0 Core)
- **Goal:** Establish a deterministic configuration persistence and activation loop between backend and frontend.
- **Tasks:**
  1. [ ] **Backend:** Add `POST /load_config` endpoint to Rocket dummy server (`main.rs`), loading and activating selected YAML files into memory.
  2. [ ] **Backend:** Update `write_config_file` to perform atomic temporary writes (`.tmp` $\rightarrow$ target file).
  3. [ ] **Frontend API:** Implement `loadConfig(fileName)` in `src/lib/api/config.api.ts` and `configuration.service.ts`.
  4. [ ] **Frontend Store:** Disambiguate reset actions in `config.svelte.ts`:
     - Implement `revertEdits()` (in-memory snapshot revert).
     - Implement `reloadFromDisk()` (re-fetch active file from backend).
     - Implement `restoreDefaults()` (load factory baseline).
  5. [ ] **Verification:** Vitest integration test validating `loadConfigFile` updates store state and strips `_uid` on roundtrip.

---

### Day 2: Settings Panel Alignment & Reactive UI Synchronization (P0 Core)
- **Goal:** Eliminate all dummy dialogs in `Settings.svelte` and ensure configuration changes propagate globally without page refreshes.
- **Tasks:**
  1. [ ] **Settings Panel:** Wire up the "Load Profile" dropdown to `controllerStore.loadConfigFile()`, prompting confirmation if unsaved edits exist.
  2. [ ] **Settings Panel:** Execute `loadConfigFiles()` on component mount and upon successful connection.
  3. [ ] **Settings Panel:** Render the active configuration filename and a visual dirty state indicator (`* Unsaved Changes`).
  4. [ ] **3D Synchronization:** Update `roboVizStore` to watch `controllerStore.getRobotModelName()` and automatically swap 3D meshes between Delta and KUKA.
  5. [ ] **Jog Synchronization:** Ensure `Jog.svelte` re-evaluates `jointPosition`, world coordinate type, and axes count when the active profile switches.
  6. [ ] **Verification:** Manual verification switching between `delta_config.yml` and `kuka_config.yml` in browser.

---

### Day 3: API Streamlining, Error Architecture & Standards (P0 Core)
- **Goal:** Clean up legacy facades, eliminate duplicate motion boilerplate, map raw controller faults, and establish deterministic API boundary testing.
- **Tasks:**
  1. [ ] **Error Mapping:** Add `getMotnErrorInfo(rslt: number)` in `src/lib/api/base/errors.ts`, translating controller `MotnErr` codes into actionable messages.
  2. [ ] **Motion Service:** Implement `executeMotionCommand<T>()` in `motion.service.ts`, eliminating the repeated `handleResponse(retry(...))` boilerplate across 25 methods.
  3. [ ] **Payload Audit:** Audit `src/lib/api/payloads.ts` to ensure all command payloads strictly adhere to controller schemas without `any` types.
  4. [ ] **Server Initialization:** Deprecate redundant getter aliases in `src/lib/services/api-runtime.ts` in favor of a clean `Server.get()` / `Server.init()` pattern.
  5. [ ] **API Boundary Testing (MSW):** Implement MSW handlers in `src/lib/api/mocks/handlers.ts` and upgrade `command-client.test.ts` with Vitest fake timers to test command polling, timeouts, and fault codes.
  6. [ ] **Verification:** Run Vitest suite to ensure all API client tests pass with 0 regressions (`pnpm vitest run`).

---

### Day 4: Multi-Kinematics Execution: KUKA 7-Axis & Delta (P0 Core & Extra 3)
- **Goal:** Guarantee complete operational and visual parity for both robot architectures.
- **Tasks:**
  1. [ ] **KUKA Config Repair:** Fix `default_config.json` and create `kuka_config.yml`:
     - Expand DH parameters to 7 links with canonical KUKA LBR iiwa geometry.
     - Add all 7 axes (indices 0..6) with certified angular limits ($-170^\circ$ to $+170^\circ$).
  2. [ ] **Jog Panel Verification:**
     - Verify `AxisJogTab.svelte` renders 7 functional sliders for KUKA and 4 for Delta.
     - Verify `WorldJogTab.svelte` renders 6-DOF controls for KUKA (`XYZRxyz`) and 4-DOF for Delta (`XYZRz`).
     - Verify `parseAxisIndex` handles multi-digit and high-index axes (`axis5`, `axis6`).
  3. [ ] **3D Kinematics:** Validate Draco GLTF asset loading for KUKA links 0 through 7 and verify coordinate frame orientation.
  4. [ ] **Stretch (Extra 3):** Implement CiA 402 drive status pills in `AxisJogTab` decoding statusword bits.
  5. [ ] **Verification:** Test robot jogging in simulation mode for both models; confirm 0 console errors.

---

### Day 5: Diagnostic Resolution, Automated Testing & Release Sign-Off (P0 & Extra 4)
- **Goal:** Clear all type errors, expand test coverage, configure Playwright with the two-tier external API strategy, and produce the certified release build.
- **Tasks:**
  1. [ ] **Clear Diagnostics:** Fix the 19 reported `svelte-check` type errors:
     - Fix `export type CoeDialogInit` in `CoeValueDialog.svelte`.
     - Add explicit typing in `syslog-demo/+page.svelte`.
     - Fix deprecated `roboVizStore` calls in `static_model/+page.svelte`.
     - Replace self-closing `<canvas />` tags in `kuka-test/+page.svelte`.
  2. [ ] **Test Coverage:** Implement unit tests for `motion.service.ts` command executor and `delta_kinematics.ts` edge cases.
  3. [ ] **Playwright E2E Setup (Two-Tier):**
     - Tier 1: Configure `playwright.config.ts` and `e2e/fixtures.ts` with `page.route` mocking for fast PR CI.
     - Tier 2: Configure `playwright.live.config.ts` and CI orchestration against the Rust dummy backend (`adeeb_robotics_controller_dummy`).
     - Implement the 4 core test flows (Jog, Config Save, E-Stop, Disconnect/Recovery) with fault injection.
  4. [ ] **Production Build:** Execute `pnpm check && pnpm build:release` to verify clean build generation.
  5. [ ] **Tag & Release:** Prepare release notes and tag `v0.3.0-alpha` on git.

---

## 3. Risk Management & Contingency Matrix

| Risk Identified | Severity | Likelihood | Mitigation Strategy |
| :--- | :---: | :---: | :--- |
| **KUKA 7-DOF Inverse Kinematics Singularity:** Redundant 7th axis causes non-unique inverse kin solutions. | High | Med | World jog on KUKA will utilize controller-side numerical resolution; frontend limits Cartesian jog to joint-interpolated moves if solver diverges. |
| **Tight Sprint Schedule (1 Week):** Scope creep from stretch features delays release freeze. | High | High | Strict gating: Extras 1 (SSE) and 2 (Docking) are staged as stretch goals. Core 1–4 take absolute precedence. |
| **Three.js Context Loss during Model Switch:** Rapidly switching models exhausts WebGL textures. | Med | Low | Implement explicit geometry/material disposal in `roboVizStore.switchRobotModel()`. |
| **Backend YAML Parser Deserialization Error:** Malformed user YAML causes controller panic. | High | Med | Backend validates YAML against schema in `.tmp` file before replacing active memory state. |
| **E2E Flakiness & External API Coupling:** Tests failing due to port conflicts or slow controller boot. | Med | Med | Adopt Two-Tier strategy: PR CI runs 100% mocked via Playwright `page.route`; Rust dummy backend runs in nightly/release gating. |

---

## 4. Release Sign-Off Checklist (DoD)

- [ ] **Type Safety:** `pnpm check` returns 0 errors and 0 warnings.
- [ ] **Automated Testing:** `pnpm vitest run` passes 100% of tests including MSW API boundary tests.
- [ ] **E2E Testing (Tier 1):** Playwright verifies Jog, Config, E-Stop, and Disconnect workflows via fast route mocking.
- [ ] **E2E Testing (Tier 2):** Live integration test passes against compiled `adeeb_robotics_controller_dummy`.
- [ ] **Build Validation:** `pnpm build` generates valid bundle without warnings.
- [ ] **Hardware Simulation:** Both Delta and KUKA 7-axis models execute motion commands cleanly in the mock controller environment.

