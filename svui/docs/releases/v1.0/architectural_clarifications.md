# SVUI Architectural Clarifications & Deep Dive (v1.0)

**Date:** September 2026  
**Location:** `/data/web/Omar/robot_controller_frontend/svui/docs/v1.0/`  
**Purpose:** Core design questions, service deconstruction, duplicate analysis, and concise naming conventions.

---

## 1. Conveyor & Container: Are They Just Motion in Different Coordinate Systems?

### The Reality of `ConveyorService` and `ContainerService`
**Yes, absolutely.** Calling them standalone `ConveyorService` and `ContainerService` in the current codebase is misleading.

When inspecting the actual backend API calls:
* **`ContainerService`**:
  - `interceptTarget(...)` $\rightarrow$ `server.groupContIntercept(groupIndex, containerIndex, ...)`
  - `descendToTarget(...)` $\rightarrow$ `server.groupContDescend(groupIndex, containerIndex, ...)`
  - `trackTarget(...)` $\rightarrow$ `server.groupContTrackPickup(groupIndex, containerIndex, ...)`
  - `ascendFromTarget(...)` $\rightarrow$ `server.groupContAscend(groupIndex, containerIndex, ...)`
* **`ConveyorService`**:
  - `interceptTarget(...)` $\rightarrow$ `server.groupConvIntercept(groupIndex, conveyorIndex, ...)`
  - `descendToTarget(...)` $\rightarrow$ `server.groupConvDescend(groupIndex, conveyorIndex, ...)`
  - `trackTarget(...)` $\rightarrow$ `server.groupConvTrackPickup(groupIndex, conveyorIndex, ...)`
  - `ascendFromTarget(...)` $\rightarrow$ `server.groupConvAscend(groupIndex, conveyorIndex, ...)`

Notice that in every single command, **the actor is the robot `group` (the arm/manipulator)**!
These are **motion trajectory commands** executed by the robot in different frames of reference:
1. **World / Base Frame:** Standard Cartesian jogging and trajectory positioning (`groupMovePos`, `groupMoveRel`, `groupJog`).
2. **Conveyor Frame ($F_{conv}$):** Moving frame synchronized with conveyor encoder velocity for dynamic rendezvous picking (`groupConvTrackPickup`).
3. **Container Frame ($F_{cont}$):** Static palletizing grid frame with pocket offsets and descend/ascend heights (`groupContDescend`).

### What is Actually Unique to Conveyor & Container?
The *only* parts that are not robot group motion are:
* **Conveyor Drive:** Setting auxiliary belt speed (`convSetSpd`).
* **Frame Calibration:** Vision calibration calculating the frame transformation matrix $^{world}T_{conv}$ and $^{world}T_{cont}$ from camera pixels (`convCalibratePos`, `contCalibratePos`).

### Architectural Recommendation
Rather than treating them as separate isolated services, they belong in the **Motion & Workcell Domain**:
* Motion primitives live together: `motionService.moveInWorld(...)`, `motionService.moveInConveyor(...)`, `motionService.moveInContainer(...)` (or a dedicated `workcellMotion` namespace).
* **Conveyor drive speed** is treated as an auxiliary motor axis.
* **Containers** are passive reference frames (fixtures/trays) with zero actuators.

---

## 2. Jog Panel: Connect to `config.axes` & Conveyors (Zero Container Coupling)

### Requirements
1. **Configuration-derived controls:** The Jog Panel must not hardcode axes or capture them only once during component initialization. Its controls should be a derived projection of the current `configStore` snapshot, so a successful configuration reload can change the number, labels, units, and limits of the controls.
2. **Explicit configuration refresh:** The Jog Panel does not need to watch or poll the backend configuration. Configuration refresh is initiated by known lifecycle events: initial connection, configuration load/activation, successful backend save, controller reconnect, or an explicit refresh action. If another client can change configuration, the backend may later publish a `configRevision`/`config.changed` event that triggers a fetch.
3. **Conveyor axes included:** Any auxiliary conveyor motor axes defined in the authoritative configuration must be joggable (forward/reverse belt run, jog speed).
4. **Containers completely excluded:** Containers are passive mechanical structures. They have no actuators, drives, or jog capability. The Jog Panel and `JogService` must never import or depend on `containerService`.
5. **Live telemetry is required:** The Jog Panel must display controller-reported TCP/world pose, joint/axis positions, drive/servo state, and stale/disconnected state. When `ui.activePanel() === 'jog'`, it must ensure `startPositionTracking()` is running unless another lifecycle owner already started it. This is telemetry polling, not configuration watching.

This distinguishes three meanings of “reactive”: 

- **Reactive rendering:** keep this. A `$derived` jog view-model rebuilds when `configStore`, telemetry, or device state changes. This is local state derivation, not backend observation.
- **Backend configuration synchronization:** do not add a configuration watcher just for the Jog Panel. Call `configService.reloadAuthoritativeConfig()` after a known change, then let the derived view-model update naturally.
- **Live telemetry synchronization:** keep the position/drive-state tracker active while the Jog Panel is the selected HMI view, or while another consumer owns the tracker. Derive the display from `controllerStatus`/`telemetryStore`; do not manually mutate a second local position copy after a jog command.

The controller remains authoritative for every motion request. If the UI's configuration snapshot is stale, the controller must reject or normalize the request and return the current configuration revision.

*(See [`jogging.md`](./jogging.md) for the jog view-model, telemetry lifecycle, and explicit refresh contract.)*

### 2.1 World-jog degrees of freedom versus physical axes

The Jog Panel must model two separate things:

1. **Physical/control axes:** entries in `config.axes`, attached to drives through `slv_idx` when present and attached to a robot kinematic group through `groups[].axs_idx_vec`.
2. **Cartesian world-jog degrees of freedom:** the command and display dimensions declared by `groups[].world_type`, such as `X`, `Y`, `Z`, `Rx`, `Ry`, and `Rz`.

Do not infer `Rx` or `Ry` from the number or kind of physical axes. A Delta robot may have several rotary physical joints while exposing only `XYZRz` as its world command space. Conversely, a serial robot may expose `XYZRxyz` even though its physical joint axes do not correspond one-to-one to the displayed Cartesian dimensions.

The Jog Panel should first normalize the configuration into two view-model inputs:

```ts
type AxisKind = 'linear' | 'rotary';
type AxisRole = 'kinematic_joint' | 'conveyor_drive' | 'auxiliary';
type WorldDof = 'x' | 'y' | 'z' | 'rx' | 'ry' | 'rz';

interface PhysicalAxisDescriptor {
  configIndex: number;       // position in config.axes for this snapshot
  kind: AxisKind;            // renderer and unit selection
  role: AxisRole;
  unit: 'mm' | 'deg';
  driveRef?: number;         // legacy slv_idx; undefined means virtual/unassigned
  kinematicRef?: {
    groupIndex: number;
    jointIndex: number;
  };
}

interface WorldDofDescriptor {
  key: WorldDof;
  kind: 'linear' | 'rotary';
  unit: 'mm' | 'deg';
  available: boolean;
}
```

When the controller schema is eventually extended, prefer explicit fields with this meaning rather than making the HMI infer them:

```yaml
axes:
  - kind: rotary             # rotary | linear
    role: kinematic_joint    # kinematic_joint | conveyor_drive | auxiliary
    drive_ref: 0             # physical drive/node reference
    kinematic_ref:
      group: 0
      joint: 0
```

The exact wire names can follow the controller convention; the important distinction is between `drive_ref` (physical hardware) and `kinematic_ref` (the joint slot used by a motion group). Until then, the HMI normalizer supplies compatible defaults.

For the current schema, use these backward-compatible defaults:

- `axis.linear === true` → `kind: 'linear'`, unit `mm`; otherwise → `kind: 'rotary'`, unit `deg`.
- `axis.slv_idx` → `driveRef`; absence means the axis is virtual or not assigned to an EtherCAT drive.
- Search `groups[].axs_idx_vec`; if an axis appears there, its array position is the `jointIndex` for that kinematic group and its role is `kinematic_joint`. An axis not referenced by a group is `auxiliary` by default; the current conveyor axis is the expected example.
- Parse `groups[].world_type`: `XYZ` → `x,y,z`; `XYZRz` → `x,y,z,rz`; `XYZRxyz` → `x,y,z,rx,ry,rz`.
- If `world_type` is absent or unrecognized, use `XYZRz` as the temporary legacy fallback and emit a configuration warning. Do not silently draw `Rx` or `Ry`.

For the current Adeeb Delta configuration, the default interpretation is:

- axes `0..2`: rotary kinematic joints;
- axis `3`: rotary kinematic `Rz` joint;
- axis `4`: linear auxiliary conveyor drive;
- world-jog dimensions: `X`, `Y`, `Z`, and `Rz` from `world_type: !XYZRz`.

The world renderer consumes `WorldDofDescriptor[]`; the axis jog tab consumes `PhysicalAxisDescriptor[]`. This prevents physical-axis metadata from being coupled to the visual layout of Cartesian controls and gives a safe migration path when the backend eventually adds explicit axis kind, role, or attachment fields.

---

## 3. Controller-Authoritative Configuration Flow

### The Problem with Eager UI Updates
Currently, editing parameters in `ConfigManager` or specialized config dialogs eagerly mutates the in-memory Svelte store (`store.updateAxis(data)`). This introduces serious issues:
1. **False Confirmation:** The UI shows the new value immediately even if the robot backend rejects it (e.g., out of soft limits, invalid gear ratio, IP conflict).
2. **State Drift:** If the backend normalizes values or recalculates dependent fields, the UI remains out of sync with hardware reality.
3. **Dirty State Pollution:** Canceling or resetting becomes error-prone once in-memory state is mutated.

### Target Requirement (Pessimistic / Authoritative Flow)
For a future phase, we establish a **controller-authoritative configuration** pattern. The HTTP API is only the transport; the controller/runtime owns validation, normalization, activation, and revision.

```mermaid
sequenceDiagram
    participant UI as Config Dialog / Drawer
    participant CSvc as ConfigService
    participant CStore as configStore
    participant API as ConfigApi
    participant BE as Controller Runtime

    UI->>UI: User edits form (held in local component draft buffer)
    UI->>CSvc: submitEntityUpdate(entityType, index, draftData)
    note over CStore: Local store is NOT modified yet!
    CSvc->>API: POST /save_cfg (or targeted entity update)
    API->>BE: Commit to controller runtime
    BE-->>API: 200 OK + configRevision
    CSvc->>API: GET /get_cfg (Fetch authoritative state)
    API-->>CSvc: Authoritative Controller JSON
    CSvc->>CStore: setAuthoritativeConfig(freshConfig)
    CStore-->>UI: Reactive update: form updates from server truth
    UI->>UI: Close edit mode / toast success
```

1. **Local Draft Isolation:** Editing forms operate on an isolated local copy inside the component.
2. **Backend Submission:** On save, the draft payload is sent to the backend.
3. **Authoritative Reload:** Only after the backend successfully commits the change does the frontend re-fetch `/get_cfg` and reload `configStore`.
4. **Derived consumers update locally:** The Jog Panel, 3D view, and configuration forms derive their presentation from the refreshed store; they do not each fetch or watch configuration independently.
5. **Staleness is explicit:** The UI can match the controller after a successful refresh, but it cannot guarantee freshness while disconnected or while another client changes the controller. Track a `configRevision` or digest and show a stale/unknown state when the revision is unavailable.

---

## 4. Codebase Duplicate Audit & Consolidation Plan

We conducted a line-by-line audit of redundant files across `svui`. Here is the breakdown of what exists and what must be pruned:

### 4.1 `controller/status.svelte.ts` vs. `controller/runtime/status.svelte.ts`
* **Finding:** Both files are **exact identical 263-line copies** (9,139 bytes each).
* **Usage:**
  - `controller/runtime/status.svelte.ts` is actively imported by `index.svelte.ts`, `runtime.svelte.ts`, `roboViz`, `jog.svelte`, `AlarmStatusIndicator.svelte`.
  - `controller/status.svelte.ts` is **not imported anywhere in the code**.
* **Action:** 
  - **DELETE** `/src/lib/stores/controller/status.svelte.ts`.
  - Consolidate active telemetry state into `stores/telemetry.svelte.ts`.

### 4.2 `controller/server.svelte.ts` vs. `controller/runtime/server.svelte.ts`
* **Finding:** Both files are **exact identical 36-line copies** defining `createServerStore()`.
* **Usage:**
  - `src/lib/stores/controller/index.svelte.ts` imports from `./runtime/server.svelte`.
  - Root `controller/server.svelte.ts` is completely unreferenced.
* **Action:**
  - **DELETE** `/src/lib/stores/controller/server.svelte.ts`.

### 4.3 Duplicate Polling Timers (`system/runtime` vs. `status.svelte.ts`)
* **Finding:** 
  - `src/lib/stores/system/runtime.svelte.ts` defines `startStatusTracking()` (5s interval) and `startPositionTracking()` (200ms/1000ms interval).
  - `src/lib/stores/controller/runtime/status.svelte.ts` (lines 129–174) ALSO defines an internal `startStatusTracking()` with its own `setInterval` requesting `getStatusInst()`.
* **Conflict:** Two separate intervals polling `getStatusInst()` leads to duplicate network queries and race conditions.
* **Action:**
  - Strip the `setInterval`, `startStatusTracking()`, and `stopStatusTracking()` from `status.svelte.ts`.
  - `status.svelte.ts` should be a **pure reactive data store**. Polling ownership belongs strictly to the service tier (`TelemetryService`).

### 4.4 Duplicate Config Loading in `SystemService` vs. `api/config.ts`
* **Finding:**
  - `src/lib/services/system.service.ts` implements `getConfiguration()` and `saveConfiguration()`.
  - `src/lib/api/config.ts` implements `loadConfiguration()`, `writeConfiguration()`, and `listConfigurationFiles()`.
* **Action:**
  - Prune `getConfiguration()` and `saveConfiguration()` from `system.service.ts`.
  - Create a single unified `ConfigService`.

### 4.5 Proxy Target Cookie Route (`/api/config/server`)
* **Finding:**
  - `src/routes/api/config/server/+server.ts` is a local SvelteKit endpoint that saves the target IP and port into a browser cookie for the Vite proxy.
  - Because it has `/config/` in its path, it creates the impression that runtime stores are fetching robot configurations.
* **Action & Naming:**
  > [!NOTE]
  > **TODO on Route Naming:**  
  > We need to think a bit more about the naming of this endpoint before committing. Options include `/api/proxy/target`, `/api/proxy/backend`, `/api/gateway/target`, or moving proxy target configuration to Tauri-native IPC in desktop mode.

---

## 5. Terminology & Concise Naming Conventions

### 5.1 Keep Names Short and Unambiguous
To avoid overly verbose enterprise boilerplate, we establish short, crisp naming:

| Verbose / Misleading Name | Proposed Concise Name | Scope |
| :--- | :--- | :--- |
| `ConfigEntityStore<T>` / `EntityCollectionStore<T>` | **`EntityStore<T>`** | Store interface for configuration entities |
| `robotConfigStore` / `ControllerStore` | **`configStore`** | Static robot config |
| `deviceStateStore` | **`deviceStore`** | Alarms, servo power, OpMode |
| `positionTrackingStore` | **`telemetryStore`** | High-frequency joint/tool positions |
| `selectedComponentType` | **`selectedSection`** | UI state |
| `addComponent` / `updateComponent` | **`addEntity`** / **`updateEntity`** | Store CRUD methods |

### 5.2 Transitioning from "Component" to "Entity"
* In Svelte, "component" means a `.svelte` UI file. Using it for robot configuration causes constant confusion.
* **Migration without breaking refactor:**
  1. Add canonical methods: `addEntity()`, `updateEntity()`, `removeEntity()`.
  2. Keep `addComponent`, `updateComponent`, and `removeLastComponent` as one-line deprecated aliases.
  3. Use **entity** for a persisted configuration object, and **view model** for a UI-derived object such as `JogItem`.
  4. No existing code breaks, but all new code and docs use the canonical terms.

### 5.3 Recommended industrial vocabulary

Use these terms consistently in v1.0 documentation and new APIs. Keep existing wire names as compatibility aliases until the backend contract is versioned.

| Concept | Preferred term | Avoid or qualify |
| --- | --- | --- |
| Physical bounded automation system | **Workcell** | “system” when the physical scope matters |
| Factory hierarchy | **Plant → line → workcell/station** | Calling every UI panel a “cell” |
| Runtime that owns motion and fieldbus access | **Controller** or **motion controller** | “backend” or “server” in operator-facing text |
| Browser/Tauri application | **HMI client** or **engineering HMI** | “frontend” in operational procedures |
| Translation between an HMI and controller/platform | **Integration gateway** or **adapter** | Direct browser access to ADS, EtherCAT, or safety functions |
| Persisted configuration object | **Configuration entity** | “component” |
| Svelte-derived display object | **View model** | “entity” when it is not persisted |
| Robot's coordinated axes | **Kinematic group** or **motion group** | Bare “group” in user-facing documentation |
| Motor/feedback hardware | **Drive** or **actuator**; **axis** for the controlled degree of freedom | Treating axis, drive, and actuator as synonyms |
| Position data from the controller | **Telemetry** with timestamp, quality, and units | “status” for high-rate position data |
| Requested asynchronous operation | **Command** with lifecycle and ID | Fire-and-forget “action” |
| Longer-running script or production sequence | **Job** or **operation** | Calling every request a command |
| Backend-originated notification | **Event** | “watcher” or implicit mutation |
| Non-safety abnormal condition | **Warning**, **alarm**, or **fault** with defined severity | Calling every error an alarm |
| Passive tray, pallet, or fixture | **Fixture**, **pallet**, or **workholding** where accurate | “container” unless it is truly a container |
| Robot reference geometry | **Coordinate frame** and **TCP/tool pose** | Unqualified “world position” |
| EtherCAT participant | **EtherCAT device/node** in new prose; retain protocol field names at the API boundary | Using “slave” in operator-facing text unless quoting the protocol |
| Configuration identity | **Entity type + stable key + revision** | Using an array index as a durable ID |

Safety terms should be precise: use **safety-rated**, **protective stop**, **safe state**, **functional safety**, and **emergency stop** only when the relevant behavior and authority are defined. An HMI “E-stop button” is an operator control/request; the safety function remains in the approved safety system.

---

## 6. Type Semantics: `EntityStore<T>` and `ConfigEntityView<T>`

### 6.1 `EntityStore<T>`
* **`T` is a single entity instance** (`Axis`, `Camera`, `Container`, `Conveyor`).
* **`EntityStore<T>`** is the store managing the array/collection of `T`:
```ts
export interface EntityStore<T> {
  getAll(): ConfigEntityView<T>[];
  getByIndex(index: number): ConfigEntityView<T> | null;
  createNew(existingCount: number): T;
  add(item: T): { success: boolean; newIndex: number; error?: string };
  update(index: number, updates: Partial<T>): { success: boolean; error?: string };
  remove(index: number): { success: boolean; error?: string };
}
```

### 6.2 `ConfigEntityView<T>` with Discriminator
The persisted domain object remains `T`. The frontend wraps it in a view model for UI-only metadata; `entityType` (or `kind`) makes that view self-describing:

```ts
export type ConfigEntityType = 
  | 'axis' 
  | 'camera' 
  | 'conveyor' 
  | 'container' 
  | 'part' 
  | 'cycle' 
  | 'group' 
  | 'ethercat' 
  | 'ethernet';

export type ConfigEntityView<T> = T & {
  uiKey: string;                    // DOM key: `${entityType}-${index}`
  index: number;                    // Collection position, not a durable entity ID
  entityType: ConfigEntityType;     // Discriminator
};
```
* **Benefit:** Event handlers like `onSave(item)` know the entity type and collection position without relying on an out-of-band UI section. If the controller later supplies stable IDs, use `entityId` for identity and retain `index` only as a collection position.
* **Compatibility:** Existing `uid`/`idx` fields can remain as deprecated UI aliases during migration; they should not be sent as controller configuration fields.
