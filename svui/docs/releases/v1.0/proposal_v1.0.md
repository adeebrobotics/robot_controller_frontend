# SVUI Architecture Proposal v1.0: Stores, Services, API Layer & Config Plumbing

**Status:** Proposed  
**Author:** Antigravity & Adeeb Robotics Team  
**Date:** September 2026  
**Target:** `svui` (SvelteKit + Tauri Robot Controller Frontend)

---

## 1. Executive Summary & Architectural Vision

The Adeeb Robot Controller UI (`svui`) has grown from an initial prototype into a capable multi-axis robotic platform supporting Cartesian/Joint jogging, 3D kinematic visualization (Delta & Serial DH), and embedded Python execution. 

However, as the application scales to support real-time high-speed streaming (SSE/WebSockets), multi-robot workcells, and responsive configuration drawers, several architectural seams have become bottlenecks:

1. **Monolithic API Client (`server.ts`)**: 800+ lines mixing 50Hz position polling with heavy YAML serialization, EtherCAT CoE mailbox transactions, and servo power switching.
2. **Overloaded Composite Store (`controllerStore`)**: Combines static hardware geometry (axes, links, containers) with volatile high-frequency joint telemetry and operational alarms.
3. **Ambiguous Service Boundaries**: Lack of a dedicated `ConfigService`, an overloaded `SystemService`, and tight coupling between motion execution and telemetry polling.
4. **Broken Config Drawer/Dialog Plumbing**: Mismatched entity IDs (`id` vs `idx`), broken addition logic (`addResult` abort), and Svelte 5 rune reactivity bugs (`$derived(() => ...)`).

### The v1.0 Vision: Unidirectional, Decoupled 4-Tier Pipeline

```mermaid
flowchart TD
    subgraph UI_Layer ["1. UI Layer (Panels, Drawers & Dialogs)"]
        JogUI["Jog Panel"]
        Viz3D["3D Visualizer"]
        HeaderUI["Header / Statusbar"]
        SettingsUI["Settings Panel / Drawers"]
        ConfigViews["Config Editors (Axes, Cameras, Conveyors, etc.)"]
    end

    subgraph Store_Layer ["2. Store Layer (Svelte 5 Runes)"]
        TelemetryStore["telemetryStore\n(Volatile, High-Freq Positions & Velocities)"]
        DeviceStateStore["deviceStateStore\n(Alarms, Servo States, Hardware Health)"]
        RobotConfigStore["robotConfigStore\n(Static Hardware Config & Sub-entities)"]
        WorkcellStore["workcellStore\n(Conveyor & Container Runtime States)"]
    end

    subgraph Service_Layer ["3. Service Layer (Business Logic & Orchestration)"]
        TelemetrySvc["TelemetryService\n(Adaptive Polling & SSE Stream Consumer)"]
        MotionSvc["MotionService\n(Kinematic Validation & Command Dispatch)"]
        JogSvc["JogService\n(Jog Queuing & Safety Limits)"]
        DeviceSvc["DeviceService\n(EtherCAT Lifecycle, PreOp/Op, Servos)"]
        ConfigSvc["ConfigService\n(Validation, Serialization, Diffs, Storage)"]
        WorkcellSvc["Workcell Services\n(ConveyorService, ContainerService)"]
        RobotLoader["RobotLoader\n(Kinematic Solver & 3D Asset Factory)"]
    end

    subgraph API_Layer ["4. API Layer (Modular HTTP & Stream Clients)"]
        TelemetryApi["telemetry.api.ts\n(Fast Polling / SSE Stream / Pos Inst)"]
        MotionApi["motion.api.ts\n(Jog, MovePos, MoveRel, Stop, E-Stop)"]
        ControlApi["control.api.ts\n(Servo Power, Clear Alarms, Digital I/O)"]
        ConfigApi["config.api.ts\n(Get/Save Config, File Presets)"]
        SystemApi["system.api.ts\n(EtherCAT CoE, Slave Scan, Interfaces)"]
    end

    subgraph Backend ["5. Robot Backend (http://127.0.0.1:55000)"]
        Daemon["Actuator Daemon / Dummy Server"]
    end

    %% UI to Store & Service
    JogUI --> JogSvc
    JogUI --> TelemetryStore
    JogUI --> DeviceStateStore
    Viz3D --> TelemetryStore
    HeaderUI --> DeviceStateStore
    SettingsUI --> ConfigSvc
    ConfigViews --> RobotConfigStore

    %% Store <-> Service
    TelemetrySvc -->|Updates| TelemetryStore
    DeviceSvc -->|Updates| DeviceStateStore
    ConfigSvc -->|Loads/Updates| RobotConfigStore
    WorkcellSvc -->|Updates| WorkcellStore
    RobotLoader -->|Instantiates Model for| RobotConfigStore

    %% Service to API
    TelemetrySvc --> TelemetryApi
    MotionSvc --> MotionApi
    JogSvc --> MotionSvc
    DeviceSvc --> ControlApi
    DeviceSvc --> SystemApi
    ConfigSvc --> ConfigApi
    WorkcellSvc --> MotionApi

    %% API to Backend
    TelemetryApi --> Daemon
    MotionApi --> Daemon
    ControlApi --> Daemon
    ConfigApi --> Daemon
    SystemApi --> Daemon
```

---

## 2. Deep Dive: Answers to Core Architectural Questions

### 2.1 Help Me Understand the Service Layer

#### A. Does `SystemService` provide services related to the UI system?
**No.** In the current implementation, `SystemService` is a misnomer.
* **What it currently does:** It mixes local frontend runtime info (`getEnvironmentInfo`, `getVersionInfo`) with robot hardware control (`initNetwork`, `initAxes`, `requestOperational`, `resetController`, `getNumSlaves`) and configuration persistence (`getConfiguration`, `saveConfiguration`).
* **Where UI concerns actually live:** App shell UI state (sidebar active panel, viz toolbar toggle, dialog open states) lives in `src/lib/stores/system/ui.svelte.ts`. Frontend connection state (IP, port, proxy cookies) lives in `src/lib/stores/system/connection.svelte.ts`.
* **v1.0 Redesign:**
  1. Rename and refocus `SystemService` to **`DeviceService`** (or `HardwareLifecycleService`). Its sole domain is the EtherCAT and controller hardware lifecycle (state transitions: Init $\rightarrow$ PreOp $\rightarrow$ Op, slave discovery, hardware reboot).
  2. Move configuration operations to a dedicated `ConfigService`.
  3. Keep UI concerns strictly in UI stores (`ui.svelte.ts`) and presentation components.

#### B. Is there a service that relates to config stores?
**Currently, no—and this is a major architectural gap.**
* Right now, `stores/controller/config.svelte.ts` talks directly to the raw HTTP endpoints in `src/lib/api/config.ts`, while `SystemService` has orphaned duplicate methods (`getConfiguration()`, `saveConfiguration()`).
* The store is forced to handle I/O, error formatting, sanitization, stripping transient UI IDs, and JSON cloning.
* **v1.0 Solution — Dedicated `ConfigService`:**
  - **Orchestrates API calls:** `loadConfiguration()`, `saveConfiguration(filename)`, `listConfigFiles()`, `exportConfig()`, `importConfig()`.
  - **Sanitization & Transformation:** Strips UI keys (`uid`, `idx`) before saving to backend; generates client-safe UI IDs on load.
  - **Validation:** Runs schema validation before submitting to the backend to prevent corrupted configs from crashing the robot controller.
  - **Diff & Dirty Tracking:** Calculates JSON patch / diffs between saved and working copies.

#### C. Why do we need `Conveyor` and `Container` as separate services?
In Adeeb's industrial workcell architecture, the robot arm interacts with two distinct physical peripheral subsystems with fundamentally different mathematics:
1. **`ConveyorService` (Dynamic Frame of Reference):**
   - Objects are in continuous motion.
   - Requires dynamic camera calibration to correlate camera pixel coordinates with conveyor encoder pulse rates.
   - Manages conveyor speed overrides and rendezvous interception (`groupConvIntercept`, `groupConvTrackPickup`).
2. **`ContainerService` (Static/Grid Frame of Reference):**
   - Objects are stationary in structured trays/pallets.
   - Requires grid calibration (width, length, spacing, pocket indexing) and palletizing z-level descends (`groupContDescend`, `groupContAscend`).
* **v1.0 Verdict:** They should remain separate services because their physical domain logic and server APIs (`group_conv_*` vs `group_cont_*`) are independent. However, they should be grouped under a unified **Workcell Domain** (`src/lib/services/workcell/`), and orchestrated by an automation service (`CycleService`).

#### D. What exactly is the 'service' of the `RobotLoader`? How does it connect with the config store?
* **What it is:** `RobotLoader` is a **Kinematic Model & 3D Asset Factory**.
* **Responsibilities:**
  1. **Kinematic Instantiation:** Based on the robot type (`Adeeb-D1000Z` Delta or `KUKA-LBR-iiwa-14-R820` Serial DH), it instantiates the mathematical solver implementing the `RobotModel` interface.
  2. **3D Asset Loading:** Fetches the Three.js GLTF/GLB models or builds procedural mesh representations.
  3. **Resource Cleanup:** Manages memory disposal of GPU geometries, materials, and textures when switching models.
* **How it connects with the Config Store:**
  - The static configuration (`config.groups[0].model_name` or `config.model`) specifies the active robot model.
  - When the config loads or changes, `roboViz/model.svelte.ts` queries `config.getRobotModelName()`.
  - It passes this name (along with kinematic parameters) to `robotLoader.loadModel(modelInput)`.
  - The resulting `RobotModel` instance is stored in `roboVizStore`. During telemetry updates, joint angles from `telemetryStore` are passed to `robotModel.forwardKinematics()`, which immediately updates the 3D meshes in Three.js.

---

## 2.2 Why is the Runtime Store Calling the Config API?

During investigation, three distinct reasons were identified for why runtime appears to call config APIs:

1. **Proxy Target Configuration Confusion (`/api/config/server`):**
   - In `stores/system/connection.svelte.ts`:
     ```ts
     const response = await fetch('/api/config/server', { method: 'POST', body: ... });
     ```
   - This endpoint is **NOT** the robot's configuration. It is a local SvelteKit server route (`src/routes/api/config/server/+server.ts`) that writes an HTTP cookie storing the target robot IP and port for SvelteKit's dev proxy. Because the route was named `/api/config/server`, it gives the false impression that runtime is hitting the robot config API.
2. **Monolithic Store Entanglement:**
   - In `stores/controller/index.svelte.ts`, the composite store exposes both static config (`loadFromServer`, `writeToServer`) and runtime tracking (`runtime/status.svelte.ts`, `runtime/server.svelte.ts`) in the same object.
3. **Legacy Polling Timer Duplication:**
   - Both `system/runtime.svelte.ts` and `controller/runtime/status.svelte.ts` had separate `startStatusTracking()` implementations running `setInterval` calls against `getStatusInst()`.

**v1.0 Action:** Rename `/api/config/server` to `/api/proxy/target`, consolidate polling into a single `TelemetryService`, and remove all configuration dependencies from the runtime layer.

---

## 2.3 Monolithic Composite Store vs. Independent Domain Stores

#### The Problem with the Current `controllerStore`
The current `controllerStore` acts as a 50+ method "god object". Components that only need to display a joint position slider or an alarm badge are forced to depend on the entire configuration store. This causes:
- Overly broad reactive updates.
- Blurred boundaries where developers call config methods from runtime components.
- Extreme difficulty when refactoring a single sub-domain (like cycles or conveyors).

#### The v1.0 Recommended Store Architecture: Scoped Domain Stores

Instead of one giant store or completely fragmented loose stores, v1.0 introduces **three clearly segregated domain tiers**:

| Store Tier | Primary Store | Update Rate | Mutability | Primary Consumers |
| :--- | :--- | :--- | :--- | :--- |
| **1. Telemetry** | `telemetryStore` | High (10–50 Hz / SSE) | Read-only (from robot) | 3D Viz, AxisSlider, PositionCard, Real-time Charts |
| **2. Device State** | `deviceStateStore` | Slow / Event (1–5 s) | Read/Write (via services) | AlarmStatusIndicator, Header, Jog Enable buttons |
| **3. Robot Config** | `robotConfigStore` | Infrequent / Manual | Read/Write (via ConfigSvc) | SettingsPanel, ConfigManager, AxesConfig, ModelLoader |
| **4. Workcell State**| `workcellStore` | Event / Motion step | Read/Write (via services) | Conveyor tabs, Container grid views, Cycle monitors |

> [!TIP]
> **Should we keep a composite store?**  
> Yes, but only as a **thin namespace / barrel facade** (`controller`) for backwards compatibility during migration. All new and refactored components will inject only their specific domain store (`robotConfigStore`, `telemetryStore`, etc.).

---

## 3. Decoupling the API Layer (`src/lib/api/`)

Currently, `src/lib/api/server.ts` is an 814-line monolith. We propose splitting the API layer into focused modules sharing a common `BaseApi` client:

```
src/lib/api/
├── client.ts              # Axios / Fetch client instance, base URL, interceptors
├── types/                 # Shared request/response DTOs
├── telemetry.api.ts       # [FAST] High-frequency queries & SSE stream listeners
├── motion.api.ts          # [COMMAND] Trajectory moves, jogging, stops
├── control.api.ts         # [SLOW] Servo power, alarm resets, digital I/O
├── config.api.ts          # [FILE] YAML config loading, saving, file list
└── system.api.ts          # [DIAGNOSTIC] EtherCAT CoE, network interfaces, slave info
```

### 3.1 `telemetry.api.ts` (Fast Updates & Stream Ready)
Decoupled completely from slow control and YAML serialization.

```ts
export class TelemetryApi extends BaseApi {
  /** High-frequency snapshot query (polling fallback) */
  async getStatusInstant(): Promise<ApiResponse<StatusData>> {
    return this.get<StatusData>('get_status_inst');
  }

  /** Specific Cartesian / Joint position fast query */
  async getAxesPositionsInstant(): Promise<ApiResponse<AxisCurrPosData>> {
    return this.get<AxisCurrPosData>('axes_get_curr_pos_inst');
  }

  /**
   * Future-proof: Server-Sent Events (SSE) stream reader
   * Connects to http://127.0.0.1:55000/events/telemetry
   */
  createTelemetryStream(onData: (data: StatusData) => void, onError?: (err: any) => void): () => void {
    const eventSource = new EventSource(`${this.baseUrl}/events/telemetry`);
    eventSource.onmessage = (event) => onData(JSON.parse(event.data));
    eventSource.onerror = (err) => onError?.(err);
    return () => eventSource.close();
  }
}
```

### 3.2 `motion.api.ts` (Motion & Jogging Execution)
Dedicated to sending actuator trajectory and jogging commands.

```ts
export class MotionApi extends BaseApi {
  // Coordinated Group Motion
  async groupMovePos(data: GroupMovePosData): Promise<ApiResponse<CmdRspRslt>>;
  async groupMoveRel(data: GroupMoveRelData): Promise<ApiResponse<CmdRspRslt>>;
  async groupJog(groupIdx: number, axisIdx: number, step: number): Promise<ApiResponse<CmdRspRslt>>;
  
  // Single Axis Motion
  async axisMovePos(data: AxisMovePosData): Promise<ApiResponse<CmdRspRslt>>;
  async axisJog(axisIdx: number, step: number): Promise<ApiResponse<CmdRspRslt>>;
  
  // Stops
  async stopAxis(axisIdx: number): Promise<ApiResponse<CmdRspRslt>>;
  async stopGroup(groupIdx: number): Promise<ApiResponse<CmdRspRslt>>;
  async emergencyStop(): Promise<ApiResponse<CmdRspRslt>>;
}
```

### 3.3 `control.api.ts` (Hardware Controls & Alarms)
```ts
export class ControlApi extends BaseApi {
  async setAxisServo(axisIdx: number, state: boolean): Promise<ApiResponse<CmdRspRslt>>;
  async setGroupServo(groupIdx: number, state: boolean): Promise<ApiResponse<CmdRspRslt>>;
  async clearAxisAlarms(axisIdx: number): Promise<ApiResponse<CmdRspRslt>>;
  async clearGroupAlarms(groupIdx: number): Promise<ApiResponse<CmdRspRslt>>;
  async setDigitalOutput(axisIdx: number, bitOffset: number, state: boolean): Promise<ApiResponse<CmdRspRslt>>;
}
```

### 3.4 `config.api.ts` (Backend YAML Operations)
```ts
export class ConfigApi extends BaseApi {
  async getActiveConfig(): Promise<ApiResponse<Controller>>;
  async saveConfig(config: Controller, fileName?: string): Promise<ApiResponse<void>>;
  async listConfigFiles(): Promise<ApiResponse<string[]>>;
}
```

---

## 4. Service Layer Separation

### 4.1 `MotionService` vs. `TelemetryService`

We decouple position updates from motion execution:

```mermaid
sequenceDiagram
    participant UI as Jog / Viz3D Component
    participant JS as JogService
    participant MS as MotionService
    participant TS as TelemetryService
    participant TStore as TelemetryStore
    participant API as Motion & Telemetry API

    %% Motion Path
    UI->>JS: jogAxis(axis: 0, step: +5mm)
    JS->>MS: executeAxisMove(0, 5)
    MS->>API: POST /axis_jog
    API-->>MS: { success: true }
    MS-->>JS: { success: true }

    %% Telemetry Path (Asynchronous, Continuous)
    rect rgb(240, 248, 255)
    note over TS, API: Independent Telemetry Loop (SSE or Polling)
    API-->>TS: Stream packet / getStatusInst()
    TS->>TStore: updateTelemetry(StatusData)
    TStore-->>UI: Reactive UI redraw (Three.js & Sliders)
    end
```

* **`MotionService`**:
  - Handles command dispatch, interlocking, motion completion checks, and emergency stops.
  - Does **not** poll positions or manage position state.
* **`TelemetryService`**:
  - Manages the position/status feed (polls `TelemetryApi` or listens to SSE stream).
  - Implements adaptive backoff (slows to 1Hz when disconnected or window hidden, ramps to 20–50Hz during active jogging).
  - Directly updates `telemetryStore`.

---

## 5. Standardizing Config Drawers & Entity Plumbing

### 5.1 The Entity Identity Standard: `UIEntity<T>`
To resolve the conflict between array indices (`idx`) and string identifiers (`id`):

```ts
/**
 * UI wrapper guaranteed for every configuration item
 */
export type UIEntity<T> = T & {
  uid: string;   // Unique key for Svelte loops: {#each items as item (item.uid)}
  idx: number;   // Zero-based index within the controller's backend array
};
```
* **Cameras**: `uid = camera.id` (already a unique string in backend schema).
* **Axes, Groups, Containers, Conveyors, Parts, Cycles**: `uid = `${entityType}_${idx}``.
* Prior to sending to the backend, `ConfigService.stripUIIds(config)` strips all `uid` and `idx` properties.

### 5.2 The Unified `ConfigEntityStore<T>` Interface
Every sub-store (`axis`, `camera`, `container`, etc.) must conform to a standardized contract:

```ts
export interface ConfigEntityStore<T> {
  getAll(): UIEntity<T>[];
  getByIndex(index: number): UIEntity<T> | null;
  createNew(existingCount: number): T;
  add(item: T): { success: boolean; newIndex: number; error?: string };
  update(index: number, updates: Partial<T>): { success: boolean; error?: string };
  remove(index: number): { success: boolean; error?: string };
}
```

### 5.3 Standardized Config View Component Props
All specialized config components (`AxesConfig.svelte`, `ContainersConfig.svelte`, etc.) will adhere to:

```ts
export interface ConfigEditorProps<T> {
  item: UIEntity<T>;
  editMode: boolean;
  onSave: (data: UIEntity<T>) => void | Promise<void>;
  onCancel: () => void;
  onEdit: () => void;
}
```

### 5.4 Fixing Svelte 5 Runes in Config Dialogs
Every occurrence of:
```svelte
<!-- BUGGY (returns function, disabled={!hasChanges} is always false) -->
const hasChanges = $derived(() => JSON.stringify(editing) !== JSON.stringify(original));
```
Will be corrected to:
```svelte
<!-- CORRECT (evaluates reactive expression to boolean) -->
const hasChanges = $derived.by(() => {
  if (!editing || !original) return false;
  return JSON.stringify(editing) !== JSON.stringify(original);
});
```

### 5.5 Responsive Drawer vs. Modal Layout Pattern
* **Desktop / Settings Page:** Opens `ConfigManager` inside a wide modal `<Dialog.Root>`.
* **Mobile / Header Quick Access:** Re-enables the `<Drawer.Root>` in [`header.svelte`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/components/panels/header/header.svelte) as a slide-over drawer from the right side, sharing the same `ConfigManager` view router.

---

## 6. Target Architecture Diagram (v1.0)

```mermaid
classDiagram
    class TelemetryApi {
        +getStatusInstant() Promise~StatusData~
        +getAxesPositionsInstant() Promise~AxisCurrPosData~
        +createTelemetryStream(onData, onError) Unsubscribe
    }

    class MotionApi {
        +axisJog(axisIdx, step)
        +groupJog(groupIdx, axisIdx, step)
        +axisMovePos(data)
        +groupMovePos(data)
        +emergencyStop()
    }

    class ControlApi {
        +setAxisServo(axisIdx, state)
        +clearAxisAlarms(axisIdx)
        +setDigitalOutput(axisIdx, bit, state)
    }

    class ConfigApi {
        +getActiveConfig() Promise~Controller~
        +saveConfig(config, fileName) Promise~void~
        +listConfigFiles() Promise~string[]~
    }

    class TelemetryService {
        -isStreaming: boolean
        +startTracking(rateHz)
        +stopTracking()
    }

    class MotionService {
        +jog(axis, step)
        +moveTo(pos)
        +stop()
    }

    class ConfigService {
        +loadConfig() Promise~Controller~
        +saveConfig(name) Promise~void~
        +sanitize(raw) Controller
    }

    class TelemetryStore {
        +currentPosition() RobotPosition
        +jointAngles() number[]
        +timestamp() number
    }

    class DeviceStateStore {
        +alarms() Alarm[]
        +servoEnabled() boolean[]
        +isEmergencyStopped() boolean
    }

    class RobotConfigStore {
        +config() Controller
        +axes() AxisConfig[]
        +groups() GroupConfig[]
        +containers() ContainerConfig[]
    }

    TelemetryService --> TelemetryApi
    TelemetryService --> TelemetryStore : writes
    MotionService --> MotionApi
    MotionService --> TelemetryStore : reads
    ConfigService --> ConfigApi
    ConfigService --> RobotConfigStore : updates
```

---

## 7. Migration & Implementation Plan

### Phase 1: API Layer Decoupling (Non-Breaking)
1. Extract `telemetry.api.ts`, `motion.api.ts`, `control.api.ts`, and `config.api.ts` from `server.ts`.
2. Have `server.ts` re-export and wrap these modular APIs to maintain 100% backward compatibility for existing services.
3. Clean up the duplicate `/api/config/server` route by renaming it to `/api/proxy/target` and updating `connection.svelte.ts`.

### Phase 2: Fix Config Drawer Plumbing & Runes Bugs
1. Fix `handleAdd` and index matching in `ConfigManager.svelte`.
2. Standardize `container.svelte.ts`, `conveyor.svelte.ts`, `part.svelte.ts`, and `cycles.svelte.ts` to index by `idx: number`.
3. Fix the `$derived.by()` reactive change detection in all 8 config dialogs.
4. Delete orphaned duplicate files: `controller/status.svelte.ts` and `controller/server.svelte.ts`.

### Phase 3: Store & Service Segregation
1. Create `TelemetryService` and `telemetryStore`. Route 3D Viz (`roboVizStore`) and `AxisSlider` to listen directly to `telemetryStore`.
2. Create `ConfigService` and decouple `stores/controller/config.svelte.ts` from direct API calls.
3. Refactor `SystemService` into `DeviceService`, moving hardware lifecycle operations into their own domain.

### Phase 4: Verification & SSE Integration
1. Validate typecheck with `pnpm check`.
2. Verify all config dialogs (Add, Edit, Save, Delete) against the mock server (`backend_resources/adeeb_robotics_controller_dummy`).
3. Connect future backend SSE stream directly to `telemetry.api.ts` with zero changes required in UI components.
