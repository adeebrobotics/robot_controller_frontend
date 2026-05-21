# Adeeb Robot Controller Frontend

Robot control system with modern web interface and cross-platform desktop application. Supports multiple robot types with extensible architecture.

## System Overview

General-purpose robot controller with real-time control, 3D visualization, and integrated scripting environment.

**Key Features:**
- Open ecosystem compatible with standard commercial hardware
- Modern API with intuitive defaults
- Extensible robot model architecture (Delta, SCARA, Cartesian, etc.)
- S-curve interpolation with torque modeling
- 6-DOF camera warping for vision applications
- Up to 4X faster refresh rates
- Cross-platform support (Windows, macOS, Linux)

**Example Robot Specifications (ARC1000 Delta):**
- Up to 200 PPM pick rate
- 0.05mm repeatability
- 15kg payload capacity
- 1000mm diameter workspace

## Repository Structure

- **[`svui/`](./svui/README.md)** - Web UI application (Svelte 5 + Tauri desktop app)
- **[`backend_resources/`](./backend_resources/)** - Backend setup and testing resources
  - [`docker/`](./backend_resources/docker/README.md) - Docker containerization
    - [`setup_docker_opensuse.md`](./backend_resources/docker/setup_docker_opensuse.md) - Real-time setup for openSUSE
  - [`dummy_server/`](./backend_resources/dummy_server/) - Rust mock server for development
- **[`docs/`](./docs/)** - Technical documentation and specifications
  - [`Typst Documentation/`](./docs/Typst%20Documentation/) - PDF manuals (robot specs, API docs)
  - [`3D_model_specs/`](./docs/3D_model_specs/) - Mechanical specifications

## Quick Start

```bash
cd svui
pnpm install
pnpm dev  # Web UI at http://localhost:5173
```

For detailed setup instructions, see [`svui/README.md`](./svui/README.md).

## Documentation

- **[Web UI Documentation](./svui/README.md)** - Complete development guide
- **[Desktop App Setup](./svui/src-tauri/README.md)** - Tauri build instructions  
- **[Docker Deployment](./backend_resources/docker/README.md)** - Backend containerization
  - **System Requirements**: Docker container needs access to machine serial info (`/sys/class/dmi/id`) for licensing and real-time CPU scheduling capabilities
  - **[OpenSUSE Real-time Setup](./backend_resources/docker/setup_docker_opensuse.md)** - Configure real-time thread access on openSUSE systems
- **[API Documentation](./svui/docs/api/api_documentation.md)** - Complete API reference
- **[Technical Manuals](./docs/Typst%20Documentation/)** - Hardware specs and system documentation

## Solutions Available

- **Turn-Key Pick & Place** - Complete automation solution
- **Robot Hardware** - Various robot types with open ecosystem compatibility  
- **Adeeb Robotics Controller** - Motion controller for robots and general automation

---

[Adeeb Robotics](https://www.adeebrobotics.com/) - Open ecosystem industrial automation

## Test Coverage Analysis

> **Current state: zero automated tests.** Vitest v3.1.1 is installed but unconfigured. The `"test"` script in `package.json` runs the dev server with `NODE_ENV=test` — it does not run any test suite. The `src/routes/(tests)/` directory contains manually-navigated browser demo pages, not automated tests. No Playwright or Cypress configuration exists.

### Recommended Frameworks

| Framework | Role | Why |
|-----------|------|-----|
| **Vitest** | Unit + integration tests | Already installed; native Vite/SvelteKit integration; fast, watch-mode-friendly |
| **@testing-library/svelte** | Component tests | Renders Svelte 5 components in jsdom; tests user-visible behavior without implementation details |
| **msw** (Mock Service Worker) | API mocking | Intercepts `fetch`/`axios` at the network level — lets service and store tests run without a real robot backend |
| **Playwright** | E2E / user-simulation tests | Cross-browser; models real user gestures (click, type, drag); first-class SvelteKit support via `@sveltejs/kit/playwright` |

**Minimum viable setup:** Vitest + msw covers ~80% of the value (services, kinematics, stores, API layer) with no browser dependency. Playwright is additive for critical user workflows.

### Coverage Gaps by Area

#### Critical — Safety-sensitive motion control

- **`src/lib/services/motion.service.ts`** (356 lines, 20+ public methods)
  No tests for retry logic, `rslt !== 0` error propagation, command ordering (servo on → move → wait → stop), or `emergencyStop()` behavior.
  _Suggested: ~15 Vitest unit tests with msw mocks_

- **`src/lib/services/jog.service.ts`** (247 lines)
  No tests for movement queue ordering, deduplication, step-size calculation per axis type, or queue clearing on error.
  _Suggested: ~12 Vitest unit tests_

- **`src/lib/robo_models/delta/delta_kinematics.ts`** (220 lines)
  Forward/inverse kinematics math is entirely untested. Errors here produce wrong physical robot positions silently.
  _Suggested: ~10 Vitest unit tests covering known position→angle pairs and singularity edge cases_

#### High — State and configuration integrity

- **`src/lib/stores/controller/config.svelte.ts`** (548 lines)
  No tests for async load/save lifecycle, `injectUIIds`/`stripUIIds` round-trip, validation-on-update, add/remove component with ID consistency, or rollback behavior on write failure.
  _Suggested: ~15 Vitest integration tests (store-level, with msw for server calls)_

- **`src/lib/api/server.ts`** (813+ lines)
  No tests for payload construction, `rslt`/`done` response parsing, cache staleness logic, or the four server-init exports.
  _Suggested: ~10 Vitest integration tests_

#### Medium — Supporting logic

- **`src/lib/utils/validation.ts`** — Schema validation for the entire controller config. No tests for rule correctness or error message content.
  _Suggested: ~10 Vitest unit tests covering valid and invalid config permutations_

- **`src/lib/stores/controller/status.svelte.ts`** — Polling loop and staleness detection. No tests for timer behavior or stale-data handling.
  _Suggested: ~6 Vitest unit tests with fake timers_

- **`src/lib/robo_models/delta/delta_model.ts`** — `validateAndConvertPosition()` coordinate conversion and unit scaling. No tests.
  _Suggested: ~6 Vitest unit tests_

#### User simulation (Playwright)

- **Jog panel workflow** — Load app → connect to mock backend (msw) → click jog step up/down buttons → assert position display updates → assert API calls were made in correct order.
- **Configuration dialog** — Open axis config dialog → change limits → save → assert validation errors appear for invalid input → assert save is blocked until errors resolved.
- **Emergency stop** — Simulate a move in progress → trigger E-Stop button → assert all motion commands are cancelled and UI enters stopped state.
- **Connection lost / reconnect** — Mock backend going offline mid-session → assert UI surfaces disconnected state → mock reconnect → assert UI recovers without page reload.

_Suggested: 4–6 Playwright E2E tests covering the above flows against the dummy Rust server in `backend_resources/adeeb_robotics_controller_dummy/`_

### Test Infrastructure Required

```
svui/
├── vitest.config.ts          # configure jsdom, coverage, setup file
├── src/
│   └── test/
│       ├── setup.ts          # global mocks (Three.js, WebGL, window.pyodide)
│       ├── mocks/
│       │   ├── server.ts     # msw request handlers for robot backend
│       │   └── handlers/     # per-endpoint mock responses
│       └── fixtures/
│           └── configs/      # sample valid/invalid robot configs for tests
├── playwright.config.ts
└── e2e/
    └── flows/                # Playwright test files
```

`package.json` test scripts also need updating — currently `"test"` starts the dev server rather than running Vitest.

### Implementation Plan

#### Phase 1 — Infrastructure (prerequisite for everything else)

- [ ] Install missing packages
  ```bash
  cd svui
  pnpm add -D @testing-library/svelte @testing-library/jest-dom msw @vitest/coverage-v8 vitest-svelte-kit
  pnpm add -D @playwright/test @sveltejs/kit/playwright
  npx playwright install chromium
  ```
- [ ] Create `svui/vitest.config.ts` — configure `environment: 'jsdom'`, point at `src/test/setup.ts`, enable coverage
- [ ] Create `svui/src/test/setup.ts` — stub `window.WebGLRenderingContext`, Three.js `GLTFLoader`, and `window.pyodide` so unit tests don't require a browser
- [ ] Create `svui/src/test/mocks/server.ts` — msw server with handlers for `GET /config`, `POST /motion/*`, `GET /status`, `POST /jog/*`
- [ ] Create `svui/src/test/fixtures/configs/delta-default.json` — valid delta robot config for use across tests
- [ ] Create `svui/playwright.config.ts` — point at `http://localhost:5173`, set `webServer` to `pnpm dev`
- [ ] Update `package.json` scripts:
  ```json
  "test":        "vitest run",
  "test:watch":  "vitest",
  "test:cover":  "vitest run --coverage",
  "test:e2e":    "playwright test"
  ```

#### Phase 2 — Safety-critical unit tests

- [ ] `src/test/services/motion.service.test.ts`
  - servo on/off success and failure paths
  - `axisMoveToPosition` retry succeeds on second attempt
  - `rslt !== 0` in response body is treated as an error
  - `emergencyStop()` calls the correct endpoint and returns before other queued commands
  - command ordering: servo-on must precede move (assert call sequence via msw)

- [ ] `src/test/services/jog.service.test.ts`
  - enqueue two moves for same axis — second replaces first (deduplication)
  - queue processes moves in FIFO order
  - `getStepValue()` returns correct mm for linear axes, degrees for angular
  - queue clears and state resets when a move command errors

- [ ] `src/test/robo_models/delta_kinematics.test.ts`
  - known input joint angles → expected world position (table-driven)
  - known world position → expected joint angles (inverse, table-driven)
  - position at workspace center produces no NaN values
  - singular/extreme position throws a typed error rather than returning NaN

#### Phase 3 — State and API integration tests

- [ ] `src/test/stores/config.store.test.ts`
  - `loadFromServer()` populates store; second call with same data is idempotent
  - `injectUIIds` / `stripUIIds` round-trip preserves all values
  - `updateConfiguration()` with an invalid value sets validation error and blocks save
  - `writeToServer()` failure rolls back `_originalConfiguration` to pre-call snapshot
  - `addComponent()` / `removeLastComponent()` keep IDs unique and sequential

- [ ] `src/test/api/server.api.test.ts`
  - `DEFAULT_PAYLOADS.base` is present on every POST request body (verified via msw)
  - response with `rslt: 1` is surfaced as `success: false`
  - `getCachedInstantQuery()` returns cached value when backend is unreachable
  - cache entry is invalidated after TTL expires (fake timers)

- [ ] `src/test/stores/status.store.test.ts`
  - polling interval fires at correct cadence (fake timers)
  - stale timestamp detected and `isStale` flag set
  - store pauses polling when tab is hidden (`visibilitychange`)

#### Phase 4 — Utility unit tests

- [ ] `src/test/utils/validation.test.ts`
  - valid delta config passes with no errors
  - axis limit `min >= max` produces a descriptive error on the correct field path
  - missing required field produces error (not silent `undefined`)
  - extra unknown fields are flagged

- [ ] `src/test/robo_models/delta_model.test.ts`
  - `validateAndConvertPosition()` converts mm → internal units correctly
  - out-of-workspace position returns a validation error, not a crash

#### Phase 5 — Playwright E2E (user simulation)

- [ ] `e2e/flows/jog-panel.spec.ts`
  ```
  Given: app loads with dummy Rust backend running
  When:  user clicks "+10mm" jog button on Axis 0
  Then:  position readout increments by 10mm
   And:  POST /jog/axis request was sent with correct axis index and step
  ```

- [ ] `e2e/flows/config-dialog.spec.ts`
  ```
  Given: config dialog is open for Axis 0
  When:  user sets max limit lower than min limit and clicks Save
  Then:  inline validation error appears on the max limit field
   And:  Save button is disabled until error is resolved
  When:  user corrects the value and saves
  Then:  dialog closes and new limits appear in the axis summary
  ```

- [ ] `e2e/flows/emergency-stop.spec.ts`
  ```
  Given: a move command is in progress (mocked via msw long-poll)
  When:  user clicks the E-Stop button
  Then:  POST /motion/emergency-stop is called immediately
   And:  jog panel shows "stopped" state
   And:  no further motion commands are sent
  ```

- [ ] `e2e/flows/disconnect-reconnect.spec.ts`
  ```
  Given: app is connected and showing live status
  When:  msw handler for /status starts returning 503
  Then:  UI surfaces a "disconnected" banner within 10 seconds
  When:  /status handler is restored to 200
  Then:  banner clears and position data resumes updating without a page reload
  ```

### Implementation Cost Estimate

Pricing: Sonnet 4.6 at $3/MTok input, $15/MTok output.

| Task | Tests | Complexity | Est. Tokens | Est. Cost |
|------|-------|-----------|------------|-----------|
| Configure Vitest + msw + setup file | — | Low | ~8k | ~$0.05 |
| `motion.service.ts` unit tests | ~15 | High | ~55k | ~$0.45 |
| `jog.service.ts` unit tests | ~12 | Med | ~35k | ~$0.28 |
| `delta_kinematics.ts` unit tests | ~10 | Med | ~25k | ~$0.20 |
| `config.svelte.ts` integration tests | ~15 | High | ~60k | ~$0.50 |
| `server.ts` API integration tests | ~10 | High | ~50k | ~$0.42 |
| `validation.ts` unit tests | ~10 | Med | ~25k | ~$0.20 |
| `status.svelte.ts` timer tests | ~6 | Low | ~15k | ~$0.12 |
| `delta_model.ts` unit tests | ~6 | Low | ~12k | ~$0.10 |
| Configure Playwright + dummy server wiring | — | Med | ~30k | ~$0.25 |
| Playwright E2E: jog panel workflow | 1–2 | High | ~45k | ~$0.38 |
| Playwright E2E: config dialog + validation | 1–2 | Med | ~35k | ~$0.28 |
| Playwright E2E: E-Stop flow | 1 | Med | ~25k | ~$0.20 |
| Playwright E2E: disconnect/reconnect | 1 | Med | ~30k | ~$0.25 |

| Tier | Subtotal |
|------|---------|
| Infrastructure setup | ~$0.30 |
| Unit + integration (Vitest) | ~$2.27 |
| E2E / user simulation (Playwright) | ~$1.36 |
| **Total** | **~$3.93** |

Combined with the refactoring TODO above (~$3.85), full implementation of both is estimated at **~$7.78**.

---

## TODO

> Refactoring recommendations from software architecture review.

### High Priority

- **`svui/src/lib/services/motion.service.ts` — Extract command executor helper.**
  Every method repeats the same `this.handleResponse(this.retry(async () => { ... }))` wrapper with identical `response.success / response.data / response.data.rslt !== 0` checking (~30 times, 355 lines). Extract a single generic `executeServerCommand<T>(command, errorMsg)` to eliminate the boilerplate and reduce the file to ~200 lines.

- **`svui/src/lib/api/server.ts` — Audit payload consistency and remove `any` types.**
  `DEFAULT_PAYLOADS` uses `any` types (line ~66). Several container/conveyor methods omit the `...DEFAULT_PAYLOADS.base` spread entirely (e.g. `contSetEmpty`, `contSetFull`). This causes silent payload mismatches. Create a typed payload builder and audit all 813 lines for consistent structure.

- **`svui/src/lib/stores/controller/` — Pick one store initialization pattern.**
  Files export factory functions (`createConfigStore()`, `createValidationStore()`, etc.) that are never called at module level — actual exports are ad-hoc functions and values. This hybrid breaks the factory pattern contract. Either instantiate factories at module level and export instances, or remove factories and use explicit module-level `$state`/`$derived` singletons consistently.

- **`svui/src/lib/api/server.ts` (lines ~766–812) — Consolidate the four server init/get exports.**
  `initServer()`, `getServerInstance()`, `getServer()` (alias), and `getServerConfig()` are used inconsistently across services and components. Replace with a single static class pattern (`Server.init()` / `Server.getInstance()`) so initialization order and access are unambiguous.

- **`svui/src/lib/api/` + `svui/src/lib/services/` — Unify error handling across three layers.**
  Three incompatible error patterns coexist: `BaseApi.handleError()` (AxiosError → ApiError), `ServerApi.getCachedInstantQuery()` try/fallback, and MotionService per-call `rslt !== 0` checks. Add a `category` field to `ApiError` (`'network' | 'timeout' | 'server' | 'cached'`) so consumers can distinguish "retry later" from "invalid input" without reimplementing that logic everywhere.

- **`svui/src/lib/types/controller.types.ts` — Replace `GroupType` string checks with a discriminated union.**
  Code currently narrows robot group types via `'SerialDH' in group.group_type` (e.g. `GroupsConfig.svelte` line ~72). Replace with a proper discriminated union (`{ kind: 'serialDH'; serialDH: SerialDHType } | { kind: 'delta'; ... }`) so TypeScript narrows automatically and the narrowing cannot silently break.

### Medium Priority

- **`svui/src/lib/components/config_dialogs/GroupsConfig.svelte` (871 lines) — Split into sub-components.**
  One component currently owns: group property editing, SerialDH joint management, Delta/Gantry/Cuboid type switching, and validation UI. Split into `GroupBasicEditor`, `GroupJointEditor`, and `GroupTypeSelector`, keeping `GroupsConfig` as a ~200-line orchestrator.

- **`svui/src/lib/stores/controller/config.svelte.ts` + `validation.svelte.ts` — Decouple validation from config.**
  `config.svelte.ts` imports and calls `validation` directly inside async write functions (lines ~102–147). Define a `ConfigValidator` interface and inject it, so the config store does not have `validation` as a hidden compile-time dependency.

- **`svui/src/lib/services/jog.service.ts` — Unify reactive and imperative state.**
  Service mixes a Svelte writable store for some state with plain class properties for `movementQueue` and `isProcessingQueue`. Migrate entirely to Svelte 5 runes (`$state`) or make all state non-reactive — do not mix both patterns in one class.

- **`svui/src/lib/stores/controller/config.svelte.ts` (lines ~175–213) — Add rollback on write failure.**
  `writeToServer()` updates `_originalConfiguration` after the network write. If a post-write step fails, the store is in an inconsistent state. Snapshot state before the write and restore on error.

- **`svui/src/lib/api/server.ts` + `svui/src/lib/stores/controller/status.svelte.ts` — Remove duplicated caching logic.**
  `ServerApi.instantQueryCache` (5-second TTL, manual staleness flags) and `ControllerStatus.statusTrackingInterval` (periodic polling with timestamp comparison) both track position/alarm data using separate stale-detection logic. Consolidate into a single cache layer that the status store consumes.

### Low Priority

- **`svui/src/lib/services/simulation.service.ts` (lines ~51–81) — Remove unreachable code after `throw`.**
  Six or more methods `throw new Error('not implemented')` then have dead `simulateDelay()` / position-mutation code below. Remove unreachable lines or add a `@todo` comment if intentionally scaffolded.

- **`svui/src/lib/painters/` + `svui/src/lib/robo_models/delta/` — Replace Three.js `any` casts with typed helpers.**
  20+ uses of `as any` / `: any` in Three.js traversal and material handling. Create a typed `ThreeObjectWithMaterial` interface and narrow-typed traversal helpers to eliminate unsafe casts.

- **`svui/src/lib/stores/controller/` — Standardize getter naming (plural vs. singular).**
  Store exports inconsistently mix `getAxes()` / `getAxis(i)`, `getParts()` / `getPart(id)`, `getConveyors()` / `getConveyor(id)`, but `getGroups()` has no singular counterpart. Settle on one convention across all controller stores.
