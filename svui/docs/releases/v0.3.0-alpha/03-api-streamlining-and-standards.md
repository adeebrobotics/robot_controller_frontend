# 03. API Architecture Evaluation, Standards Alignment & Discrepancy Audit

**Status:** Approved for Implementation  
**Release Target:** v0.3.0-alpha (October 15, 2026)  
**Modules Affected:** `src/lib/api/`, `src/lib/services/`, `src/lib/stores/`, `svui/docs/api/`, `backend_resources/adeeb_robotics_controller_dummy/`

---

## 1. Executive Summary & Audit Scope

This document provides a comprehensive technical evaluation of the SVUI API layer, its adherence to industrial robotics requirements, its documentation fidelity against [`svui/docs/api/`](file:///data/web/Omar/robot_controller_frontend/svui/docs/api/), and an in-depth audit of its integration with the services and stores layers.

Following the recent architectural refactoring on branch `pre/v3a`, the API layer moved from monolithic Axios wrappers toward a domain-partitioned client model (`RobotApiClient`, `CommandClient`, `MotionApi`, `ControlApi`, etc.). However, our deep scan revealed critical bugs, layer impedance mismatches, conflicting cache systems, and discrepancies between documentation and runtime code that must be resolved for the **v0.3.0-alpha** release.

---

## 2. Industrial Standards Architecture Alignment

Industrial robotics controllers (e.g., KUKA KRC, Beckhoff TwinCAT, Fanuc R-30iB, Staubli CS9, and OPC UA Robotics Companion Specifications) operate under strict non-negotiable constraints regarding safety, latency, determinism, and state machine transitions.

```
+---------------------------------------------------------------------------------------------------+
|                                 INDUSTRIAL ROBOTICS API PRINCIPLES                                |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  1. Safety & Criticality Separation (ISO 10218-1 / ISO 13849-1)                                   |
|     - E-Stop must NEVER be an asynchronous polled command subject to queue delays or head-of-     |
|       line blocking. It must dispatch with immediate transport preemption and freeze the client.  |
|                                                                                                   |
|  2. Idempotency & Command Tokens (PackML / Semi E54 / Industrial RPC)                             |
|     - Mutating operations require monotonic tokens (`cmd_idx`).                                   |
|     - Current client uses Math.random() up to Number.MAX_SAFE_INTEGER; industrial standards       |
|       require monotonic sequence numbers or UUIDs to guarantee non-collision and audit trails.    |
|                                                                                                   |
|  3. Conformance to Drive Profiles (IEC 61800-7 / CANopen CiA 402)                                 |
|     - Drive status cannot be reduced to a boolean `servo_on`. Industrial controllers must expose   |
|       the 8 canonical CiA 402 states (Switch On Disabled, Ready to Switch On, Operation Enabled,  |
|       Quick Stop Active, Fault) and permit explicit transitions (e.g., Fault Reset 0x0080).       |
|                                                                                                   |
|  4. Deterministic Timeouts & Circuit Breakers                                                     |
|     - Hard upper bounds on in-flight operations with circuit breakers (`MASTER_TIMEOUT_MS`).      |
|     - Hierarchical timeout budgets: HTTP transport < Polling deadline < Master circuit breaker.   |
+---------------------------------------------------------------------------------------------------+
```

### 2.1. Safety Preemption & Emergency Stop Flaw
* **Industry Standard (ISO 13849-1 / ISO 10218):** Emergency stop and safety stop signals represent the highest criticality. They must execute immediately, bypass all software movement queues, and never be blocked behind pending commands.
* **Current Implementation Defect:** In [`motion.api.ts:234`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/motion.api.ts#L234), `emergencyStop()` uses `reqAndWait('emergency_stop', ...)`. It dispatches `POST /emergency_stop`, receives a random `cmd_idx`, and enters a polling loop with `GET /emergency_stop/<cmd_idx>`.
* **Remediation for Alpha:**
  1. When E-Stop is triggered, immediately call `apiStore.abortActiveRequests()`, dropping in-flight trajectory requests.
  2. Clear the movement queue in `jogService`.
  3. Send `POST /emergency_stop` directly without waiting for a multi-second polling cycle.
  4. Lock the UI into the emergency stop state instantly.

### 2.2. Monotonic Command Tokens (`cmd_idx`)
* **Industry Standard:** Asynchronous command tokens must be deterministic, ordered, and non-colliding to ensure sequential audit logging and prevent race conditions.
* **Current Implementation Defect:** In [`command-client.ts:81`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/commands/command-client.ts#L81):
  ```typescript
  const cmd_idx = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);
  ```
* **Remediation for Alpha:** Replace pseudo-random generation with a monotonic millisecond counter:
  ```typescript
  let commandSequence = 0;
  export function generateCommandIndex(): number {
    return (Date.now() % 100000000) * 100 + (++commandSequence % 100);
  }
  ```

### 2.3. Drive State Machine (CANopen CiA 402)
* **Industry Standard:** The IEC 61800-7 standard defines 8 discrete states for servo motor drives (Not Ready to Switch On, Switch On Disabled, Ready to Switch On, Switched On, Operation Enabled, Quick Stop Active, Fault Reaction Active, Fault).
* **Current Implementation Defect:** The controller backend and SVUI collapse this rich profile into a boolean `servo_on: boolean`. When a drive faults or enters Quick Stop, the UI only observes `servo_on: false`, depriving the operator of actionable diagnostics.
* **Remediation for Alpha:** Decode the 16-bit statusword (Object 0x6041) into explicit CiA 402 state pills in the Jog and EtherCAT panels.

### 2.4. Timeout Budget Conflict: Master Circuit Breaker vs. `requestOp`
* **Current Defect:** 
  - `apiStore` master timeout circuit breaker: `MASTER_TIMEOUT_MS = 60,000 ms` (60 seconds).
  - EtherCAT operational mode request in [`payloads.ts:33`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/payloads.ts#L33): `REQ_OP_TIMEOUT_MS = 5000ms * 20 attempts = 100,000 ms` (100 seconds).
* **Conflict:** If an EtherCAT network with multiple physical slaves takes 65 seconds to transition to operational mode, `apiStore`'s master timeout will abort the connection at 60s, disable the server, and report a fatal timeout while `requestOp` was actually still validly progressing.
* **Remediation:** Adjust `REQ_OP_REQ_OPTS` to `{ waitTime: 2500, maxAttempts: 20 }` (50s) to keep it strictly within the 60s master circuit breaker envelope.

---

## 3. Documentation vs. Implementation Discrepancy Audit

A comprehensive comparison between [`svui/docs/api/ref.json`](file:///data/web/Omar/robot_controller_frontend/svui/docs/api/ref.json), [`svui/docs/api/main.typ`](file:///data/web/Omar/robot_controller_frontend/svui/docs/api/main.typ), [`svui/docs/reference/`](file:///data/web/Omar/robot_controller_frontend/svui/docs/reference/), and the codebase revealed the following discrepancies:

| Category | Item | Documentation (`ref.json` / `main.typ`) | SVUI Implementation | Severity | Required Action |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Config API** | Config File Activation | **Missing entirely**; only `get_config`, `save_config`, `get_config_files` are documented. | **Missing entirely**; `Settings.svelte` displays a dummy dialog with no backend call. | **Blocker** | Add `POST /load_config { file_name }` to backend, API, and documentation. |
| **Response Types** | `EcatCmdData` vs `CmdRspRslt` | `ref.json:1537` defines `cmd_idx`, `rslt`, `done` as required fields. | `CmdRspRslt` in `types/common.ts` omits `cmd_idx`. | **Medium** | Add `cmd_idx?: number` to `BaseResponse` interface. |
| **Error Codes** | Motion Error Names | `error-codes.md` lists all 45+ error names (`NotServoedOn`, `JointPosLimits`, etc.). | `command-client.ts` formats raw hex `"failed with error code 0x100A"`. | **High** | Implement `getMotnErrorInfo()` in `errors.ts` to surface human-readable names. |
| **Conveyor API** | Calibration Return Data | `ref.json:1031` documents `GroupConvCamData` return structure. | `conveyor.service.ts:47` discards returned data and returns `void`. | **Low** | Update `conveyor.service.ts` to return `ServiceResponse<GroupConvCamData>`. |
| **Server Config** | Server Settings Persistence | `ref.json:31` documents `GET /config/server` and `POST /config/server`. | Implemented in Rocket backend, but frontend hardcodes `/api` proxy. | **Low** | Maintain proxy for browser, document Tauri native override. |

---

## 4. Architecture & Layer Connections Audit: Services & Stores

Our line-by-line inspection of [`base.service.ts`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/base.service.ts), [`motion.service.ts`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/motion.service.ts), [`telemetry.api.ts`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/telemetry.api.ts), and controller stores revealed six critical flaws:

```
[ UI Component: Jog.svelte ]
         |
         v
[ Service: MotionService ]  <--- (Repeats handleResponse(retry(...)) 25 times)
         |
         v
[ BaseService: isSuccessful ] <--- CRITICAL BUG: Returns true when done=true even if rslt != 0!
         |
         v
[ Facade: ServerApi ]        <--- Redundant 695-line pass-through layer
         |
         v
[ Domain Client: MotionApi ]
         |
         v
[ CommandClient / TrackedClient ] <--- Already checks rslt !== 0 and returns failure!
         |
         v
[ Transport: HttpApiClient (Axios) ]
```

### 4.1. Critical Bug: `BaseService.isSuccessful` Logic Flaw
In [`src/lib/services/base.service.ts:25-37`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/base.service.ts#L25-L37):

```typescript
protected isSuccessful(response: unknown): boolean {
    if (response && typeof response === 'object') {
        // Check if response is CmdRspRslt type
        if ('done' in response) {
            return (response as CmdRspRslt).done; // <-- BUG!
        }
        // Check if response has rslt field
        if ('rslt' in response) {
            return (response as { rslt: number }).rslt === 0;
        }
    }
    return true;
}
```
* **The Flaw:** Every command response from ARC contains **both** `done: boolean` and `rslt: number`. Because `if ('done' in response)` is evaluated first, `isSuccessful` returns `response.done`. When a command completes with an error (e.g., `{ done: true, rslt: 4106 }`), `isSuccessful` returns **`true`**!
* **The Resulting Hack:** Because `BaseService` was returning `true` for failed commands, `motion.service.ts` had to manually duplicate an error check inside every single method:
  ```typescript
  if (!response.success || !response.data?.done || response.data?.rslt != 0) {
      throw new Error(`Failed to ...`);
  }
  ```
* **Fix for Alpha:** In `base.service.ts`, require **both** `done === true` AND `rslt === 0`:
  ```typescript
  protected isSuccessful(response: unknown): boolean {
      if (response && typeof response === 'object') {
          const res = response as { done?: boolean; rslt?: number };
          if (res.done !== undefined && res.rslt !== undefined) {
              return res.done === true && res.rslt === 0;
          }
          if (res.rslt !== undefined) return res.rslt === 0;
          if (res.done !== undefined) return res.done === true;
      }
      return true;
  }
  ```

### 4.2. Conflicting Cache Layers: `TelemetryApi` vs. `runtime.svelte.ts`
* In [`telemetry.api.ts:58-64`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/api/telemetry.api.ts#L58-L64), `getCachedInstantQuery()` intercepts failed or unreachable requests. If cached data from within $5000\,\text{ms}$ exists, it returns `{ success: true, data: { ...cached, isStale: true } }`.
* In [`runtime.svelte.ts:74-88`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/stores/system/runtime.svelte.ts#L74-L88), `startStatusTracking()` polls every $5000\,\text{ms}$. When the backend disconnects, `TelemetryApi` returns `success: true`. `runtime.svelte.ts` sees `response.success === true`, assumes the connection is healthy, and delays reporting `_statusHealth = 'disconnected'` by up to 10 seconds!
* **Fix for Alpha:** Remove the caching fallback from `TelemetryApi`. The API client must report real network status. Caching and staleness belong exclusively in the store layer.

### 4.3. Dangerous Busy-Looping in `groupMotionDoneWait`
In [`motion.service.ts:306-310`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/motion.service.ts#L306-L310):
```typescript
public async groupMotionDoneWait(groupIndex: number) {
    while (!(await this.groupMotionDone(groupIndex)).data) {
        await new Promise(resolve => setTimeout(resolve, 500));
    }
}
```
* **The Flaw:** `groupMotionDone` is an asynchronous command that dispatches `POST /group_motion_done` and polls `GET /group_motion_done/<cmd_idx>`. Looping every 500ms sends overlapping POST requests.
* **Backend Panic:** In `backend_resources/adeeb_robotics_controller_dummy/src/main.rs:1472`, the Rust controller explicitly panics on overlapping requests:
  ```rust
  panic!("motn group motion done: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?");
  ```
* **Fix for Alpha:** Remove `groupMotionDoneWait`. All trajectory commands (`groupMovePos`, `groupMoveRel`) already block and resolve only when `done: true` is returned by the controller.

### 4.4. Parameter Dropping in Motion Commands
In [`motion.service.ts:44-59`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/motion.service.ts#L44-L59):
```typescript
public async axisMoveToPosition(axisIndex: number, position: number, precision: number): Promise<ServiceResponse<void>> {
    ...
    const response = await server.axisMovePos(axisIndex, position); // precision is dropped!
}
```
* The `precision` parameter is accepted in the public method signature but dropped before calling `server.axisMovePos`. If speed percentage or precision is required, it must either be sent via `axisSetSpdPrcn` or passed to the command.

### 4.5. State Paradigm Inconsistency in `jog.service.ts`
* The rest of SVUI has been fully migrated to **Svelte 5 Runes** (`$state`, `$derived`).
* [`jog.service.ts:53`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/services/jog.service.ts#L53) still uses Svelte 4 `writable<JogState>`, forcing `Jog.svelte` to maintain manual subscriptions.
* **Fix for Alpha:** Migrate `jog.service.ts` to Svelte 5 runes.

### 4.6. Redundant Call Chain & Dead `retry()` Boilerplate
* A single user click currently passes through 6 layers: `CommandClient` $\rightarrow$ `MotionApi` $\rightarrow$ `ServerApi` $\rightarrow$ `MotionService` $\rightarrow$ `BaseService.retry` $\rightarrow$ `BaseService.handleResponse` $\rightarrow$ UI.
* In `BaseService.retry`:
  ```typescript
  maxAttempts = 1 // absolutely non of the backend commands are meant to pass on subsequent retries
  ```
  The author explicitly noted that backend commands cannot be retried, yet `this.retry(async () => ...)` wraps all 25 methods in `motion.service.ts`.
* **Fix for Alpha:** Eliminate `this.retry()` and extract a single generic command executor.

---

## 5. Concrete Refactoring Solutions & Blueprints

### 5.1. Corrected `BaseService`
```typescript
// src/lib/services/base.service.ts
export class BaseService {
  protected isSuccessful(response: unknown): boolean {
    if (response && typeof response === 'object') {
      const res = response as { done?: boolean; rslt?: number };
      if (res.done !== undefined && res.rslt !== undefined) {
        return res.done === true && res.rslt === 0;
      }
      if (res.rslt !== undefined) return res.rslt === 0;
      if (res.done !== undefined) return res.done === true;
    }
    return true;
  }

  protected async handleResponse<T>(operation: Promise<ApiResponse<T>>): Promise<ServiceResponse<T>> {
    try {
      const res = await operation;
      if (!res.success) {
        return { success: false, error: res.error?.message || 'Operation failed' };
      }
      return { success: this.isSuccessful(res.data), data: res.data };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : String(error) };
    }
  }
}
```

### 5.2. Generic `MotionService` Command Runner
```typescript
// src/lib/services/motion.service.ts
export class MotionService extends BaseService {
  private async executeCommand<T extends { done?: boolean; rslt?: number }>(
    call: (srv: ServerApi) => Promise<ApiResponse<T>>,
    actionDescription: string
  ): Promise<ServiceResponse<T>> {
    const srv = Server.get();
    const res = await call(srv);

    if (!res.success) {
      const faultMsg = res.error?.message || actionDescription;
      logger.error(`[MotionService] ${actionDescription} failed:`, faultMsg);
      return { success: false, error: faultMsg };
    }

    if (res.data && res.data.rslt !== undefined && res.data.rslt !== 0) {
      const faultInfo = getMotnErrorInfo(res.data.rslt);
      return {
        success: false,
        error: `${actionDescription}: [0x${res.data.rslt.toString(16).toUpperCase()}] ${faultInfo.name} - ${faultInfo.message}`
      };
    }

    return { success: true, data: res.data };
  }

  public async axisMoveToPosition(axisIndex: number, position: number): Promise<ServiceResponse<AxisMovePosData>> {
    return this.executeCommand(
      (srv) => srv.axisMovePos(axisIndex, position),
      `Move Axis ${axisIndex} to position ${position}`
    );
  }
}
```

### 5.3. Fault Code Lookup Table (`errors.ts`)
```typescript
// src/lib/api/base/errors.ts
export const MOTN_ERRORS: Record<number, { name: string; message: string }> = {
  0x0000: { name: 'Success', message: 'Operation completed successfully' },
  0x1001: { name: 'NetworkError', message: 'EtherCAT bus communication error' },
  0x1002: { name: 'InvalidAxsIdx', message: 'Commanded axis index is out of range' },
  0x100A: { name: 'NotServoedOn', message: 'Motion commanded while drive is disabled' },
  0x100B: { name: 'JointPosLimits', message: 'Joint position soft limit reached' },
  0x100C: { name: 'JointVelLimits', message: 'Commanded velocity exceeds axis limit' },
  0x100E: { name: 'WorldPosLimits', message: 'TCP position exceeds cylindrical workspace limits' },
  0x101A: { name: 'VelMoveCurrRun', message: 'Velocity move currently running' },
  0x1028: { name: 'EmergnStopPrsd', message: 'Emergency stop asserted' },
  0x1029: { name: 'MotionAxisFalt', message: 'Drive internal hardware fault' },
};

export function getMotnErrorInfo(rslt: number): { name: string; message: string } {
  return MOTN_ERRORS[rslt] ?? {
    name: 'UnknownFault',
    message: `Controller error code 0x${rslt.toString(16).toUpperCase()}`
  };
}
```

### 5.4. Unified `Server` Singleton (`api-runtime.ts`)
```typescript
// src/lib/services/api-runtime.ts
export class Server {
  private static instance: ServerApi | null = null;

  public static init(config: ApiConfig = DEFAULT_CONFIG): ServerApi {
    this.instance = composeServer(config);
    return this.instance;
  }

  public static get(): ServerApi {
    if (!this.instance) {
      this.instance = composeServer(DEFAULT_CONFIG);
    }
    return this.instance;
  }
}

// Deprecated aliases for backwards compatibility
export const getServer = Server.get;
export const getServerInstance = Server.get;
export const initServer = Server.init;
```

---

## 6. Actionable Remediation Checklist for v0.3.0-alpha

- [ ] **Fix `BaseService.isSuccessful`** to require `done === true` and `rslt === 0`.
- [ ] **Remove `groupMotionDoneWait`** to prevent backend Rocket panics.
- [ ] **Implement `POST /load_config`** in Rocket dummy backend and `ConfigApi`.
- [ ] **Embed `getMotnErrorInfo`** into `CommandClient` error messages.
- [ ] **Remove fake cache returns** from `TelemetryApi.getCachedInstantQuery`.
- [ ] **Align `REQ_OP_TIMEOUT_MS`** (50s) to be less than `MASTER_TIMEOUT_MS` (60s).
- [ ] **Migrate `jog.service.ts`** from Svelte 4 `writable` to Svelte 5 `$state`.
- [ ] **Pass `precision` / speed percentage** correctly in motion commands.
