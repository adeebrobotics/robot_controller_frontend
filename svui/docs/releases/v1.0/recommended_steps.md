# SVUI v1.0 Architectural Migration & Implementation Plan

**Location:** `/data/web/Omar/robot_controller_frontend/svui/docs/v1.0/`  
**Status:** Recommended Execution Plan  
**Date:** September 2026

---

## Overview

This roadmap outlines the recommended, step-by-step phases to transition the SVUI codebase from its current tangled state to the clean, decoupled v1.0 architecture. 

Each phase is designed to be **non-breaking and independently verifiable**, ensuring that tests, build pipelines, and manual developer flows continue working throughout.

---

## Phase 1: Safe Pruning & Duplicate Consolidation (Immediate)

**Goal:** Eliminate redundant files, clean up duplicate polling, and remove dead code with zero breaking changes.

### Step 1.1: Prune Orphaned Store Duplicates
* **Actions:**
  - Delete unused file: `src/lib/stores/controller/status.svelte.ts` (the active implementation is in `controller/runtime/status.svelte.ts`).
  - Delete unused file: `src/lib/stores/controller/server.svelte.ts` (the active implementation is in `controller/runtime/server.svelte.ts`).
* **Verification:** Run `pnpm check` to confirm no imports were broken.

### Step 1.2: Remove Duplicate Polling from `status.svelte.ts`
* **Actions:**
  - In `src/lib/stores/controller/runtime/status.svelte.ts`, remove the internal `statusTrackingInterval`, `startStatusTracking()`, and `stopStatusTracking()`.
  - Leave `updateStatus(data)` and all derived position/servo/alarm getters intact.
  - Telemetry polling is now owned solely by `src/lib/stores/system/runtime.svelte.ts` via `getStatusInst()`.
* **Verification:** Inspect browser console to ensure only one periodic network request is dispatched for `getStatusInst`.

### Step 1.3: Prune Unused Config Methods from `system.service.ts`
* **Actions:**
  - Remove `getConfiguration()` and `saveConfiguration()` from `src/lib/services/system.service.ts`.
  - Update any test or demo callers in `api-endpoints.ts` to call `controllerStore.loadFromServer()` or `controllerStore.writeToServer()`.
* **Verification:** Run `pnpm check`.

---

## Phase 2: Fix Broken Config Drawers & Reactive Runes (High Priority Bug Fixes)

**Goal:** Fix the non-functional Add item flow, correct ID indexing, and repair Svelte 5 change detection in all configuration dialogs.

### Step 2.1: Fix `handleAdd` in `ConfigManager.svelte`
* **Actions:**
  - In `src/lib/components/config_dialogs/shared/ConfigManager.svelte` (lines 119–162):
    - Replace the broken `let addResult: any = false;` check with a clean return from the store:
      ```ts
      const result = store[addMethod](newItem);
      if (!result.success) {
        toast.error(`Failed to add ${itemType}: ${result.error}`);
        return;
      }
      loadConfigData();
      showEdit(result.newIndex);
      ```
* **Verification:** In the Settings panel, click "Axes" $\rightarrow$ "Add Axis". Confirm the dialog opens in edit mode with the new item instead of silently aborting.

### Step 2.2: Harmonize Indexing Across Entity Stores
* **Actions:**
  - Standardize `container.svelte.ts`, `conveyor.svelte.ts`, `part.svelte.ts`, and `cycles.svelte.ts`:
    - Switch `updateContainer(container)`, `updateConveyor(conveyor)`, `updatePart(part)`, and `updateCycle(cycle)` from searching by `item.id` to using `item.idx` (matching `config.svelte.ts`).
    - Standardize `createNew*` methods to include `idx`.
* **Verification:** Edit a Container or Conveyor in `ConfigManager`, click Save, and verify that the values persist in the store without logging `"item with ID undefined not found"`.

### Step 2.3: Correct Svelte 5 `$derived.by()` in All Config Dialogs
* **Actions:**
  - In each config component:
    - `AxesConfig.svelte`
    - `CamerasConfig.svelte`
    - `ContainersConfig.svelte`
    - `ConveyorsConfig.svelte`
    - `CyclesConfig.svelte`
    - `GroupsConfig.svelte`
    - `PartsConfig.svelte`
    - `EthercatConfig.svelte`
    - `EthernetConfig.svelte`
  - Replace:
    ```svelte
    const hasChanges = $derived(() => JSON.stringify(editing) !== JSON.stringify(original));
    ```
  - With:
    ```svelte
    const hasChanges = $derived.by(() => {
      if (!editing || !original) return false;
      return JSON.stringify(editing) !== JSON.stringify(original);
    });
    ```
* **Verification:** In each dialog, the "Save" button should be disabled when unmodified, and immediately enable as soon as an input field is changed.

### Step 2.4: Derive Jog Controls from the Authoritative Config Snapshot
* **Actions:**
  - In `src/lib/components/panels/jog/components/AxisJogTab.svelte`:
    - Replace the static `const axisConfig = getAxisConfig();` with a `$derived.by()` view-model based on the current `configStore` snapshot.
    - Do not add a backend configuration watcher or polling loop to the Jog Panel.
    - Trigger `configService.reloadAuthoritativeConfig()` from known lifecycle events: initial connection, configuration load/activation, successful save, reconnect, explicit refresh, or a future `config.changed` event.
    - Derive TCP pose, joint positions, servo state, alarms, and telemetry freshness from `controllerStatus`/`telemetryStore`.
    - When `ui.activePanel() === 'jog'`, ensure `startPositionTracking()` is running; reuse an existing tracker instead of starting a second interval.
    - Do not optimistically replace physical position with the requested target; wait for controller telemetry after a command is accepted or completed.
    - Normalize physical axes separately from world-jog DOFs: use `config.axes` plus `groups[].axs_idx_vec` for physical/joint controls, and `groups[].world_type` for the Cartesian drawing.
    - Use legacy defaults until the backend schema grows explicit metadata: missing `linear` means rotary, `linear: true` means linear, unmapped axes are auxiliary, and missing `world_type` falls back to `XYZRz` with a warning.
    - Automatically generate sliders with correct units (`mm` vs `°`), soft limits, and servo toggles.
    - Support auxiliary conveyor drive jog controls while maintaining zero coupling to containers (see [`jogging.md`](./jogging.md)).
* **Verification:** After an authoritative configuration reload, loading a configuration with different axes immediately updates the number of physical-axis controls without a page refresh. World controls are generated from `world_type`, not physical-axis count: the current Delta default renders `XYZRz`, while `Rx/Ry` appear only when explicitly advertised. Opening the Jog Panel starts or reuses live position tracking, and the Position Card and axis controls update from controller telemetry. A stale or disconnected telemetry state is visible to the operator, and the controller remains the final validator for every jog request.

---

## Phase 3: Decouple the API Layer (Fast Telemetry vs. Slow Control & Config)

**Goal:** Break up `src/lib/api/server.ts` into modular, domain-specific API clients sharing an HTTP core.

### Step 3.1: Create Modular API Files
* **Files to create:**
  - `src/lib/api/telemetry.api.ts`: `getStatusInst()`, `axes_get_curr_pos_inst()`, `group_get_curr_pos_inst()`, and `createTelemetryStream()`.
  - `src/lib/api/motion.api.ts`: `axisJog()`, `groupJog()`, `axisMovePos()`, `groupMovePos()`, `stopAxis()`, `emergencyStop()`.
  - `src/lib/api/control.api.ts`: `setAxisServo()`, `setGroupServo()`, `clearAxisAlarms()`, `clearGroupAlarms()`, `setDigitalOutput()`.
  - `src/lib/api/config.api.ts`: `getConfig()`, `saveConfig()`, `getConfigFiles()`.
  - `src/lib/api/system.api.ts`: `initEthercatNetwork()`, `initAxes()`, `requestOpMode()`, `coeRead()`, `coeWrite()`.
* **Backwards Compatibility:**
  - In `src/lib/api/server.ts`, compose these modular APIs into `ServerApi` so existing callers continue working without import changes.

### Step 3.2: Reorganize Proxy Target Route
* **Actions:**
  - Address the confusion where `/api/config/server` sets SvelteKit proxy cookies, looking like robot configuration.
  > [!NOTE]
  > **TODO on Route Naming:**  
  > We need to think a bit more about the naming of this endpoint before committing. Options include `/api/proxy/target`, `/api/proxy/backend`, `/api/gateway/target`, or delegating backend target selection to Tauri-native IPC in desktop mode.
  - Update `src/lib/stores/system/connection.svelte.ts` accordingly.

---

## 4. Phase 4: Service & Store Domain Segregation

**Goal:** Establish clean service boundaries, create a dedicated `ConfigService`, and separate high-frequency telemetry from static configuration.

### Step 4.1: Introduce `ConfigService`
* **Actions:**
  - Create `src/lib/services/config.service.ts`:
    - Handles fetching `/get_cfg` and saving `/save_cfg`.
    - Handles schema pre-validation.
    - Strips UI transient keys (`uid`, `idx`) before saving to backend.
    - Injects `uid`, `idx`, and `entityType` upon loading.
  - Refactor `stores/controller/config.svelte.ts` to delegate all I/O and sanitization to `ConfigService`.

### Step 4.2: Decouple Telemetry from MotionService
* **Actions:**
  - Create `src/lib/services/telemetry.service.ts`:
    - Manages the continuous position/status tracking loop.
    - Consumes `TelemetryApi.getStatusInstant()` or `createTelemetryStream()` (SSE).
    - Writes telemetry data directly to `telemetryStore`.
  - In `MotionService`:
    - Keep only motion command execution (`axisJog`, `groupMovePos`, etc.).
    - Remove all position polling responsibilities.

### Step 4.3: Refactor `SystemService` into `DeviceService`
* **Actions:**
  - Rename `SystemService` to `DeviceService` in `src/lib/services/device.service.ts`.
  - Focus its scope strictly on hardware lifecycle: EtherCAT bus initialization, PreOp $\rightarrow$ Op transitions, EtherCAT device discovery, and emergency resets.

### Step 4.4: Clarify Workcell Motion & Coordinate Systems
* **Actions:**
  - Recognize that `conveyor.service.ts` and `container.service.ts` primarily execute robot group motion in different coordinate frames (`$F_{conv}$` and `$F_{cont}$`).
  - Unify trajectory commands under `MotionService` / `WorkcellMotion` (`groupConv*` and `groupCont*`).
  - Treat conveyor speed as an auxiliary motor control and containers as passive fixture frames.
  - Ensure `JogService` and Jog Panel interact only with robot axes and conveyor axes—completely isolated from `containerService`.

---

## 5. Phase 5: Authoritative Server-as-Source-of-Truth & SSE Streaming

**Goal:** Modernize configuration updates and unlock ultra-low-latency 3D rendering.

### Step 5.1: Implement Authoritative Config Saving
* **Actions:**
  - In `ConfigManager` and dialogs:
    - User edits remain in local form state.
    - Submitting "Save" calls `configService.saveEntity(entityType, index, draft)`.
    - UI store does **not** mutate eagerly.
    - On backend confirmation, `configService.reloadAuthoritativeConfig()` fetches the fresh config from the controller and updates the store.
    - Ensures 100% fidelity between UI and robot controller hardware state.

### Step 5.2: Server-Sent Events (SSE) Telemetry Stream
* **Actions:**
  - When backend implements the `/events/telemetry` SSE endpoint:
    - Activate `TelemetryApi.createTelemetryStream()`.
    - `TelemetryService` automatically switches from polling (`getStatusInst`) to streaming.
    - 3D visualizer receives continuous 50Hz smooth kinematic frame updates with near-zero HTTP connection overhead.

---

## 6. Phase 6: Python Scripting Subsystem v1.0 (Simulation & Direct Running, Disk Path Loading, Web vs Local)

**Goal:** Establish 100% script portability between simulation mode and real hardware, disk path file loading, and dual execution modes. Full specification: [`python-scripting-requirements.md`](./python-scripting-requirements.md).

### Step 6.1: Dynamic Runtime Resolution in `arc.py`
* **Actions:**
  - Update `static/pymodules/arc.py` and `backend_resources/adeeb_robotics_controller_dummy/arc.py`.
  - Implement `_resolve_server_url()`: auto-detect Pyodide Web Worker (`sys.modules['__main__'].SERVER_URL`) vs native execution (`os.environ.get('ARC_SERVER_URL', 'http://127.0.0.1:55000/api')`).
  - Add `set_server_url(url)` programmatic override and `is_simulation_mode()` introspection.
  - Ensures identical script code executes seamlessly across simulation and hardware.

### Step 6.2: Disk Path Loading in Script Editor
* **Actions:**
  - In `PyodideEditorPanel`: add disk path input bar, "Open" trigger, "Browse..." native/web file picker, and "Reload" action.
  - Support dirty state indicator (`Modified` vs `Saved`) and presets dropdown (`pack_expo_demo.py`).
  - Provide host filesystem access bridge via Tauri IPC (`dialog.open`, `fs.readTextFile`) and web file input fallback.

### Step 6.3: Dual Execution Engine (Run on Web vs Run Script Local)
* **Actions:**
  - Add execution mode toggle in editor UI:
    - **Run on Web (Safer for testing)**: Pyodide Web Worker, proxied REST API calls, memory isolation, immediate worker kill on Stop.
    - **Run Script (Local)**: Spawns native `python3` session, direct loopback HTTP/IPC, unbuffered terminal streaming, PID tracking with `SIGINT`/`SIGKILL` cleanup and E-Stop interlock.
  - Implement `localScriptRunner.service.ts` to manage native session lifecycle.

---

## Summary Matrix of Migration Phases

| Phase | Description | Key Files Affected | Risk Level | Breaking? |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | Prune dead copies & duplicate intervals | `controller/status.svelte.ts`, `server.svelte.ts` | Very Low | No |
| **Phase 2** | Fix ConfigManager Add & Runes Change detection | `ConfigManager.svelte`, all `*Config.svelte` | Low | No |
| **Phase 3** | Split `server.ts` into modular API clients | `src/lib/api/*` | Low (Wrapped) | No |
| **Phase 4** | Extract `ConfigService` & `TelemetryService` | `config.service.ts`, `telemetry.service.ts` | Medium | No |
| **Phase 5** | Authoritative config reload & SSE streaming | `ConfigManager.svelte`, `telemetry.api.ts` | Low | No |
| **Phase 6** | Python Scripting v1.0 (Simulation/Hardware, Disk Path, Web/Local) | `arc.py`, `pyodide-editor-panel.svelte`, `localScriptRunner.service.ts` | Low | No |
