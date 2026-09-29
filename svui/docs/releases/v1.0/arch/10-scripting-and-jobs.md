
# Scripting and Jobs

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

The scripting subsystem provides browser-based Python editing, validation, and trajectory preview through Pyodide in a Web Worker, and hands off production execution to the controller as a bounded job. The Worker owns local analysis; the controller owns execution. The two stages connect through a job manifest carrying capabilities, limits, and audit context.

This document specifies the two-stage model, the Pyodide Worker architecture and protocol, preview and dry-run, the job manifest, controller-side execution, cancellation semantics, sandbox boundaries, and the strategic role of browser staging. Service responsibilities are in [06-service-architecture.md](./06-service-architecture.md); command lifecycle in [03-command-lifecycle.md](./03-command-lifecycle.md).

## 2. Execution architecture: Web staging vs Local execution

The scripting subsystem supports two distinct execution paths and an authoritative hand-off model, designed for complete script portability between **Simulation Mode** (digital twin) and **Direct Running** (physical hardware):

```text
Path A — Run on Web (Safer for testing)
  Pyodide WASM Worker · browser memory sandbox · proxied REST API calls
  Edit · lint · syntax check · dry-run · 3D trajectory preview · digital-twin simulation

Path B — Run Script (Local)
  Native Python session (python3) · host process bridge · direct socket/IPC
  Full Python ecosystem (NumPy, OpenCV, sensors) · production cycle execution

Stage 2 — Controller job hand-off
  Manifest validation · authorization · deterministic execution · audit trail
```

### 2.1 The Parity Principle (Zero-Change Portability)
A central v1.0 requirement is that the **exact same Python script file** runs without modification across all four operational permutations:
1. **Web Staging in Simulation Mode**: Pyodide runs in the browser, issuing proxied `/api` calls against the virtual kinematic engine.
2. **Web Staging on Live Hardware**: Pyodide runs in the browser, issuing proxied `/api` calls to physical EtherCAT drives with memory isolation.
3. **Local Direct in Simulation Mode**: Native `python3` session runs on the host machine against the local simulator/dummy backend.
4. **Local Direct on Live Hardware**: Native `python3` session runs on the controller host with direct hardware real-time control.

The client library (`arc.py`) automatically discovers its runtime environment:
- If `sys.modules['__main__'].SERVER_URL` is set: connects via the browser web proxy (`http://localhost:5173/api`).
- If `ARC_SERVER_URL` or `SERVER_URL` is present in environment: connects to the specified remote controller IP.
- Default fallback: connects to local controller endpoint `http://127.0.0.1:55000/api`.

### 2.2 Script File Management & Disk Path Loading
The HMI script editor provides persistent filesystem disk path integration:
- **Disk Path Input Bar**: Allows typing or pasting absolute/relative filesystem paths (`/home/user/scripts/palletize.py`).
- **Open / Load Action**: Reads the script file from disk and populates the CodeMirror editor.
- **Native & Web File Browsing**: In Tauri desktop builds, integrates with OS native file pickers; in web browser builds, utilizes HTML5 File API (`<input type="file" accept=".py,.txt" />`).
- **Dirty State Tracking**: Real-time buffer diffing indicates whether editor changes diverge from the on-disk file.
- **Hot Reload**: Reloads the file from disk if modified externally by a developer IDE.

### 2.3 Run on Web (Safer for Testing) vs Run Script (Local)
The operator selects the execution strategy directly from the editor header:
- **Run on Web**: Uses Pyodide in the Web Worker. This mode is explicitly designated as "Safer for testing": it cannot access the host operating system, cannot corrupt local files, and an infinite loop or unhandled exception is safely terminated by destroying the worker (`worker.terminate()`) without affecting the controller or UI responsiveness.
- **Run Script (Local)**: Spawns a native `python3` process on the host machine. Output (stdout/stderr) streams unbuffered into the HMI terminal. Stopping a local script dispatches a process signal (`SIGINT` then `SIGKILL`) and simultaneously issues an emergency stop to the controller if motion is active.

## 3. Pyodide Worker architecture

Pyodide runs in a dedicated Web Worker (`/pyodide-worker.mjs`), isolated from the main UI thread:

```text
Scripting Panel (UI)
  └─> PyodideWorkerService (main thread singleton)
        └─> Web Worker (/pyodide-worker.mjs)
              └─> Pyodide WASM runtime
```

The Worker is lazily initialized on the first `asyncRun()` call. It executes in a separate global context with no DOM access. Python code runs against injected context objects (mock kinematic classes, configuration snapshots) and optional mounted files.

Worker isolation provides:

- Main-thread responsiveness during long-running analysis.
- A clean cancellation mechanism via `worker.terminate()`.
- Timeout enforcement independent of the UI thread.
- Containment of infinite loops or runaway computation.

## 4. Worker message protocol

### Main → Worker

```ts
interface WorkerMessage {
  id: number;                        // auto-incrementing request ID
  python: string;                    // Python code to execute
  context?: Record<string, any>;     // JS objects exposed in Python scope
  files?: Array<{
    url: string;                     // fetch URL
    path: string;                    // mount path in Pyodide filesystem
  }>;
}
```

### Worker → Main

```ts
interface WorkerResponse {
  id?: number;                       // matches request ID on final result
  type?: 'stdout' | 'stderr';
  content?: string;
  result?: any;                      // Python execution result
  error?: string;                    // traceback or error message
}
```

Stdout/stderr messages stream as they occur without an `id`. The final result or error message includes the matching `id`.

### Request/response flow

```text
1. asyncRun(python, context?, files?)
   ├─ generate id = ++lastId
   ├─ register one-time listener for this id
   └─ postMessage({ id, python, context, files })

2. Worker executes Python
   ├─ stdout → postMessage({ type: 'stdout', content: '...' })
   └─ stderr → postMessage({ type: 'stderr', content: '...' })

3. Execution completes
   └─ postMessage({ id, result: ..., error: ... })
```

An output callback wires streamed output to the SysTray console:

```ts
type OutputCallback = (type: 'stdout' | 'stderr', content: string) => void;
pyodideWorkerService.setOutputCallback(callback);
```

## 5. Worker lifecycle

```text
NOT_CREATED → RUNNING → TERMINATED → NOT_CREATED (cycle repeats)
```

- The Worker is created lazily on first `asyncRun()`.
- `isRunning()` returns true while the Worker instance exists.
- `terminate()` destroys the Worker entirely. A new Worker is created on the next `asyncRun()`.
- Termination is the only cancellation mechanism — a hard kill with no graceful interrupt.

Script execution state machine:

```text
IDLE → RUNNING → COMPLETED
              → ERROR
COMPLETED/ERROR → IDLE (user resets or runs new script)
```

The state machine is managed by `PyodideWorkerService` and surfaced to the scripting panel. Output streams to the SysTray console during `RUNNING`.

## 6. Preview and dry-run

The Worker executes scripts against mock kinematic classes injected through `context`. The mock classes mirror the controller's kinematic interface:

- Forward kinematics: joint angles → part orientations.
- Inverse kinematics: target pose → joint angles.
- Limit checks against configuration snapshots.

The script produces a trajectory: a sequence of waypoints with joint angles, world poses, and timing. The HMI renders predicted waypoints in Three.js as a preview overlay, allowing the operator to inspect the motion before committing to the controller.

Dry-run validation catches syntax errors, runtime exceptions, limit violations, and unreachable targets in the browser. The preview is a staging artifact; the controller revalidates the trajectory against authoritative configuration, current hardware state, and safety limits before execution.

Sim-to-real parity comes from the same kinematics crate compiling to WASM (browser) and native (controller). A trajectory validated in the digital twin matches the physical execution down to machine tolerance, with deterministic CPU-based kinematics on both sides.

## 7. Job manifest

Production execution is a controller-side job. The hand-off carries a manifest:

```ts
interface JobManifest {
  jobId: string;                  // unique job identifier
  author: string;                 // operator/author identity
  digest: string;                 // content hash of the script/trajectory
  capabilities: string[];         // requested permissions (e.g. 'motion.group', 'io.write')
  maxDuration: number;            // ms execution budget
  motionEnvelope: {               // bounded workspace for the job
    maxReach: number;
    maxSpeed: number;
    maxForce?: number;
    forbiddenZones?: Zone[];
  };
  configRevision: string;         // configuration snapshot the job was validated against
  trajectory?: TrajectoryWaypoint[];  // sanitized trajectory from preview
  script?: string;                // sanitized Python source (if controller-side execution)
}
```

The manifest is the contract between browser staging and controller execution. It carries identity, authorization scope, resource limits, and the configuration revision the job was validated against. The controller validates the manifest before execution: capabilities against the operator's authorization, envelope against current limits, revision against active configuration, digest against the submitted content.

## 8. Controller-side execution

The controller exposes a job RPC domain (see [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) §2):

```text
POST /jobs/validate    — validate manifest without executing
POST /jobs/submit      — submit for execution, returns jobId
GET  /jobs/{jobId}     — job status and progress
POST /jobs/{jobId}/cancel — request cancellation
GET  /jobs/{jobId}/result — final result and audit record
```

Job execution follows the command lifecycle (see [03-command-lifecycle.md](./03-command-lifecycle.md)): the job is a long-running command with `accepted → executing → completed/failed/cancelled/timed_out` states. Job progress is reported through telemetry events; the HMI displays status, output, and telemetry correlation.

The controller executes the job deterministically:

- Validates the manifest against authoritative state.
- Checks capabilities and authorization.
- Enforces the motion envelope and duration budget.
- Executes the trajectory or script against the real kinematic engine.
- Reports progress, completion, and result.
- Records an audit entry: job ID, author, digest, capabilities, start/end time, result, config revision.

## 9. Cancellation semantics

Two cancellation domains operate independently:

**Worker cancellation (local)** — `PyodideWorkerService.terminate()` destroys the Worker. This cancels local analysis, preview, and dry-run. It is immediate and total: the Worker process is killed and recreated on next use.

**Job cancellation (controller-side)** — a submitted job is cancelled through `POST /jobs/{jobId}/cancel`. The controller decides whether the job can be cancelled (motion in progress may require a controlled stop rather than an abort) and reports the result. Cancellation follows the command lifecycle: the job transitions to `cancelled` when the controller accepts the cancellation.

Worker termination does not cancel an accepted controller job. A job submitted to the controller has an independent lifecycle; the HMI requests cancellation through the job RPC, and the controller executes the stop. This distinction is explicit: the Worker owns local computation; the controller owns physical execution.

## 10. Sandbox and security boundaries

The Pyodide Worker is a sandbox for analysis, not an execution authority:

- The Worker has no direct controller access. It runs Python in an isolated context with injected mocks.
- The gateway mediates the hand-off: the job manifest passes through the controller RPC boundary, where it is validated and authorized.
- Capabilities are scoped: a job requests specific permissions (`motion.group`, `io.write`); the controller grants or denies based on operator authorization and current mode.
- Audit trail: every job records author, digest, capabilities, result, and timestamp.
- Resource limits: `maxDuration` and `motionEnvelope` bound execution; the controller enforces them.

Browser scripting is staging. The controller is the execution authority. A script validated in the Worker is a candidate; the controller decides whether to run it.

## 11. Strategic role

The scripting subsystem is the "safe diagnostics and commissioning" staging area in the Adeeb stack:

- **AI-optimized motion code** — generative AI or RL policies produce motion trajectories. The Worker validates them against the digital twin before commitment.
- **Deterministic guardrailing** — stochastic or non-deterministic outputs are filtered through analytical kinematics and acceleration bounds in the controller before reaching drive amplifiers.
- **Sim-to-real parity** — the same Rust kinematics crate compiles to WASM (browser staging) and native (controller execution). A trajectory validated in the digital twin matches the physical machine.
- **Commissioning workflow** — engineers write, preview, and validate scripts in the HMI, then hand off to the controller for production execution without leaving the tool.

The Worker is the staging area; the controller is the execution authority. The manifest is the contract between them.

## 12. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [06-service-architecture.md](./06-service-architecture.md) — PyodideWorkerService responsibilities
- [03-command-lifecycle.md](./03-command-lifecycle.md) — job command lifecycle, cancellation
- [02-rpc-api-architecture.md](./02-rpc-api-architecture.md) — jobs RPC domain
- [09-visualization-architecture.md](./09-visualization-architecture.md) — trajectory preview rendering, kinematics parity
- [11-integration-and-deployment.md](./11-integration-and-deployment.md) — gateway-mediated hand-off, authorization
