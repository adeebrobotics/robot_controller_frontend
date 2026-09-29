# Adeeb Robot Controller UI (SVUI) v1.0: Python Scripting Requirements Specification

**Document Version:** 1.0.0  
**Status:** Approved Specification  
**Target Release:** SVUI v1.0  
**Date:** September 2026  
**Audience:** Frontend Engineers, Robotics Engineers, Firmware/Backend Developers, QA  

---

## 1. Executive Summary & Vision

The Python Scripting subsystem in the Adeeb Robot Controller UI (`svui`) allows robotics engineers and automation technicians to write, inspect, simulate, and execute multi-axis motion and process automation scripts directly from the control interface.

In v1.0, the scripting subsystem is elevated from an isolated browser-only prototype into a dual-mode execution environment supporting two complementary workflows:
1. **Simulation & Web Staging ("Run on Web")**: A safe, browser-sandboxed environment (Pyodide in a Web Worker) making proxied HTTP API calls. It allows developers to test logic against the digital twin and simulated kinematics without risking machine damage or UI freeze.
2. **Direct Hardware Execution ("Run Script (Local)")**: Direct execution via a native host Python session (`python3`) running on the local controller or workstation. It bypasses web sandboxing to achieve native performance, full access to standard Python libraries (NumPy, OpenCV, PyTorch, custom hardware drivers), and deterministic command streaming.

Critically, **script files must achieve 100% portability**: the exact same Python script file must run seamlessly across both simulation mode and direct hardware running, as well as across web and local execution environments, without modifying script code.

```
+-----------------------------------------------------------------------------------+
|                            ARC Script Editor (UI)                                |
|                                                                                   |
|  [ File: /home/user/scripts/palletize.py ] [ Open Disk ] [ Browse... ] [ Save ]    |
|  Mode: (o) Run on Web (Safer for testing)   ( ) Run Script (Local)                |
|  [ ▶ Run ] [ ⏹ Stop ] [ 🗑 Clear ]                                                |
+------------------------------------------+----------------------------------------+
                     |                                         |
                     v                                         v
   +------------------------------------+   +------------------------------------+
   |       RUN ON WEB (SANDBOX)         |   |         RUN SCRIPT (LOCAL)         |
   |                                    |   |                                    |
   | • Pyodide WASM in Web Worker       |   | • Native Python Session (python3)  |
   | • Calls /api via Web Proxy         |   | • Tauri Child Process / Local RPC  |
   | • Zero risk to OS or Hardware      |   | • Direct Socket / IPC Execution    |
   | • Ideal for Simulation & Staging   |   | • Access to NumPy, OpenCV, Sensors |
   | • Worker termination on Stop       |   | • SIGINT / Process Kill on Stop    |
   +------------------------------------+   +------------------------------------+
                     |                                         |
                     +--------------------+--------------------+
                                          |
                                          v
                     +-----------------------------------------+
                     |         Unified arc.py Client           |
                     |   Auto-detects runtime environment:     |
                     |   Web Pyodide vs Native Controller Host |
                     +-----------------------------------------+
                                          |
                                          v
                     +-----------------------------------------+
                     |      Adeeb Controller Backend / API     |
                     |       (Simulation Mode or Hardware)     |
                     +-----------------------------------------+
```

---

## 2. Requirement 1: Simulation Mode & Direct Running Compatibility

### 2.1 The Parity Principle (Zero-Change Portability)
A script written against the `arc` library (e.g. `pack_expo_demo.py`) must run without alteration whether:
- The controller is running in **Simulation Mode** (kinematics evaluated against the 3D digital twin without physical EtherCAT drives energized).
- The controller is connected to **Real Hardware** in an industrial cell.
- The script is executed inside the **Web Browser UI** via Pyodide.
- The script is executed from a **Local Terminal / Native Python Session** on the controller machine.

### 2.2 Unified `arc.py` Client Library Architecture
The `arc.py` module serves as the universal Python client library. In prior prototypes, `arc.py` had conflicting hardcoded server definitions:
```python
# Legacy issue:
# server = "http://127.0.0.1:55000/api"                # for running python scripts on local machine
server = sys.modules['__main__'].SERVER_URL + '/api' # for running python scripts in web based UI
```
Running this outside Pyodide immediately threw an `AttributeError: module '__main__' has no attribute 'SERVER_URL'`.

#### v1.0 Resolution Specification
`arc.py` must dynamically resolve the target backend endpoint using the following precedence:

```python
import os
import sys

def _resolve_server_url() -> str:
    """
    Dynamically resolve the Adeeb Robot Controller API base URL based on
    the active runtime environment.
    """
    # 1. Check for Pyodide Web Worker injection in __main__
    if '__main__' in sys.modules and hasattr(sys.modules['__main__'], 'SERVER_URL'):
        base = getattr(sys.modules['__main__'], 'SERVER_URL')
    # 2. Check for explicit environment variable overrides
    elif 'ARC_SERVER_URL' in os.environ:
        base = os.environ['ARC_SERVER_URL']
    elif 'SERVER_URL' in os.environ:
        base = os.environ['SERVER_URL']
    # 3. Default to standard local controller endpoint
    else:
        base = "http://127.0.0.1:55000"
    
    base = base.rstrip('/')
    return base if base.endswith('/api') else f"{base}/api"

server = _resolve_server_url()

def set_server_url(url: str) -> None:
    """Programmatically override the target server URL at runtime."""
    global server
    base = url.rstrip('/')
    server = base if base.endswith('/api') else f"{base}/api"

def get_server_url() -> str:
    """Return the currently configured server endpoint URL."""
    return server
```

### 2.3 Runtime Environment Detection Matrix

| Runtime Environment | Discovery Mechanism | Target Endpoint Default | Transport |
| :--- | :--- | :--- | :--- |
| **Web Browser (Pyodide Worker)** | `sys.modules['__main__'].SERVER_URL` | `origin + '/api'` (e.g. `http://localhost:5173/api`) | Browser Fetch / XMLHttpRequest proxied by SvelteKit `/api/[...slug]` |
| **Local Host (Native Python Session)** | `os.environ.get('ARC_SERVER_URL')` or fallback | `http://127.0.0.1:55000/api` | Standard Python `requests` library over TCP loopback |
| **Remote Controller Machine** | `ARC_SERVER_URL="http://192.168.1.100:55000"` | Configured IP + `/api` | Standard Python `requests` library over LAN |
| **Container / Docker Cell** | `ARC_SERVER_URL="http://arc-backend:55000"` | Container host + `/api` | Bridge network HTTP |

### 2.4 Simulation vs Hardware Introspection
Scripts must be capable of querying controller operational mode without breaking compatibility:
- `arc.is_simulation_mode() -> bool`: Returns `True` if the backend is operating in virtual simulation mode (mock EtherCAT / virtual kinematics).
- `arc.get_system_status() -> dict`: Returns active alarms, servo power states, cycle state, and execution mode.
- In both simulation and direct running, motion commands (`group_move_pt`, `axis_move_vel`, `group_conv_to_cont_cyc`, etc.) use identical polling and error-reporting mechanics (`req_and_poll_rsp`).

---

## 3. Requirement 2: Open Script Files from Disk Path

### 3.1 Motivation & User Workflows
Engineers maintain script libraries in version-controlled repositories on the controller workstation (e.g. `git clone` into `/home/operator/adeeb_scripts`). Operators must be able to:
1. Load a script by specifying its absolute or relative path on disk.
2. Browse the filesystem visually to pick a script.
3. See at a glance which file is currently loaded and whether local edits have dirtied the buffer.
4. Reload the file from disk if modified externally by an IDE (VS Code, Vim).
5. Save changes back to disk.

### 3.2 UI Specifications (Path Toolbar & Editor Header)

```
+--------------------------------------------------------------------------------------------------+
| Path: [/home/user/scripts/pack_expo_demo.py                     ] [ Open ] [ Browse... ] [ ↺ Reload ] |
| Status: ● Modified  |  Encoding: UTF-8  |  Size: 1.4 KB                                         |
+--------------------------------------------------------------------------------------------------+
```

1. **Disk Path Input Field**:
   - Monospace text input allowing typing or pasting of filesystem paths (`/data/scripts/cycle1.py`, `./scripts/test.py`, `C:\Adeeb\Scripts\demo.py`).
   - Supports keyboard `Enter` to trigger file loading.
   - Retains recently opened paths in `localStorage` for rapid switching via a history dropdown.
2. **"Open" Button**:
   - Dispatches a request to load the file located at the specified disk path.
3. **"Browse..." Button**:
   - In desktop/Tauri mode: Invokes the native OS file picker dialog (`tauri-plugin-dialog` or `@tauri-apps/api/dialog`).
   - In standard web browser mode: Triggers an `<input type="file" accept=".py,.txt" />` element, reading file content into the editor via `FileReader` / `File.text()` and populating the filename in the path input.
4. **"Reload" Button**:
   - Re-reads the file from the disk path, discarding unsaved editor changes after a confirmation prompt.
5. **Dirty State Indicator**:
   - Visual badge (`Saved` vs `● Modified`) indicating whether the editor content diverges from the disk content.
6. **Built-in Presets Dropdown**:
   - Quick access to system example scripts shipped with the controller:
     - `pack_expo_demo.py` (Conveyor to container pick-and-place cycle)
     - `homing_and_jog.py` (Group home, axis calibration, and relative moves)
     - `coe_scanner.py` (EtherCAT CoE object dictionary inspector)
     - `blank_template.py` (Boilerplate script with `from arc import *`)

### 3.3 File Access Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / Engineer
    participant UI as PyodideEditorPanel (Svelte 5)
    participant Bridge as Local File Bridge (Tauri / Dev Route)
    participant FS as Host Filesystem (Disk)

    User->>UI: Enter path "/data/scripts/demo.py" & click "Open"
    alt Running in Tauri Desktop App
        UI->>Bridge: invoke('read_script_file', { path })
        Bridge->>FS: fs::read_to_string(path)
        FS-->>Bridge: File contents
        Bridge-->>UI: { content, path, size, modifiedTime }
    else Running in Browser (Dev / Host Proxy)
        UI->>Bridge: POST /api/script/open-disk { path }
        Bridge->>FS: fs.promises.readFile(path, 'utf-8')
        FS-->>Bridge: File contents
        Bridge-->>UI: { content, path, size }
    else Pure Web (Browse Fallback)
        User->>UI: Click "Browse..."
        UI->>User: Display Native Browser File Picker
        User->>UI: Select "demo.py"
        UI->>UI: Read via File.text()
    end
    UI->>UI: Update CodeMirror editor & clear dirty state
    UI-->>User: Display script in editor with "Ready" badge
```

---

## 4. Requirement 3: Run on Web vs Run Script (Local)

### 4.1 Comparative Architectural Matrix

The HMI must provide two distinct, explicitly labeled execution modes:

| Feature / Metric | Run on Web (Safer for Testing) | Run Script (Local) |
| :--- | :--- | :--- |
| **Target Audience** | Commissioning, algorithm testing, staging, digital-twin validation | Production cycles, high-rate control, external sensor integration |
| **Execution Engine** | Pyodide (Python 3.11/3.12 compiled to WebAssembly) | Native host Python interpreter (`python3` binary on host OS) |
| **Execution Context** | Dedicated Web Worker (`/pyodide-worker.mjs`), isolated from UI thread | Native OS process spawned on the controller host or workstation |
| **API Transport** | HTTP REST requests to `/api/*` routed through the SvelteKit proxy | Direct HTTP requests to `http://127.0.0.1:55000/api` or native IPC |
| **Safety Profile** | **Maximum Isolation**: Sandboxed in browser memory. Cannot access host files, cannot spawn processes, cannot crash native daemons. | **Native Authority**: Unrestricted OS access. Interlocked with controller E-Stop and emergency motion abort. |
| **Stop Mechanism** | Immediate `worker.terminate()`. Completely kills worker thread and cleans memory instantly. | OS process signal: `SIGINT` (graceful interrupt), followed by `SIGKILL` if unresponsive, plus controller `emergency_stop()`. |
| **External Dependencies** | Pure Python or Pyodide WASM wheels (micropip: `requests`, `numpy`) | Full native Python ecosystem (`opencv-python`, `torch`, `scipy`, `pyserial`, `can`) |
| **Recommended Usage** | **Step 1 in workflow**: Verify kinematics, simulate pick-and-place, dry-run trajectories in 3D visualizer | **Step 2 in workflow**: Execute continuous industrial production on physical delta/SCARA robot |

### 4.2 "Run on Web" (Safer for Testing) Technical Architecture

```text
+------------------------------------------------------------------------+
| Main UI Thread (SvelteKit)                                             |
|   └─> pyodideWorkerService (Singleton)                                 |
|         ├─ setOutputCallback(cb) -> streams output to UI terminal      |
|         ├─ asyncRun(code, context, files)                              |
|         └─ terminate() -> instant hard-kill of worker thread           |
+-----------------------------------+------------------------------------+
                                    | postMessage / onmessage
                                    v
+------------------------------------------------------------------------+
| Dedicated Web Worker (/pyodide-worker.mjs)                            |
|   ├─ Isolated global scope (no direct DOM or window access)            |
|   ├─ Pyodide WASM Runtime                                              |
|   ├─ In-memory Virtual Filesystem (FS):                                |
|   │    └─ /arc.py (mounted from static assets)                         |
|   ├─ stdout / stderr interceptor -> posted back to main thread         |
|   └─ requests library calls -> resolved through browser fetch to /api  |
+------------------------------------------------------------------------+
```

#### Key Guarantees:
1. **Thread Responsiveness**: Heavy trajectory computation or infinite loops in user scripts (`while 1: pass`) cannot freeze the 60fps Three.js 3D viewport or the Jog controls.
2. **Instant Termination**: Clicking "Stop" calls `worker.terminate()`, instantly killing the WebAssembly runtime. A fresh worker is lazily spawned for the next run.
3. **Dry-Run & Simulation Interlocking**: In simulation mode, API calls update the virtual controller state without commanding physical EtherCAT amplifiers.

### 4.3 "Run Script (Local)" Technical Architecture

```text
+------------------------------------------------------------------------+
| Main UI Thread (SvelteKit)                                             |
|   └─> localScriptRunnerService (Singleton)                             |
|         ├─ start(scriptPath, code)                                     |
|         ├─ stop(sessionId)                                             |
|         └─ onOutput(cb), onExit(cb)                                    |
+-----------------------------------+------------------------------------+
                                    | IPC / HTTP Stream
                                    v
+------------------------------------------------------------------------+
| Host Process Execution Bridge (Tauri Child Process / Server Runner)    |
|   ├─ Environment injection: ARC_SERVER_URL=http://127.0.0.1:55000/api  |
|   ├─ Spawns: python3 [-u] <script_path>                                |
|   ├─ Pipes: stdout -> UI terminal, stderr -> UI terminal               |
|   ├─ Tracks: PID & execution status                                    |
|   └─ Termination: Sends SIGINT -> waits 500ms -> sends SIGKILL         |
|                   Triggers controller emergency stop if motion active  |
+------------------------------------------------------------------------+
                                    |
                                    v
+------------------------------------------------------------------------+
| Native Operating System (Linux / Windows / macOS)                      |
|   └─ Process: python3 /data/scripts/production_cycle.py                |
|        └─ Direct HTTP / Socket connection to Robot Controller Backend   |
+------------------------------------------------------------------------+
```

#### Key Guarantees:
1. **Unbuffered Streaming**: Invoked with `python3 -u` (unbuffered binary stdout/stderr) so that `print()` statements and progress logs appear in the UI terminal in real time.
2. **Process Lifecycle & Cleanup**: The HMI tracks the running child process ID (PID). Closing the application or pressing "Stop" terminates the child process cleanly to prevent orphaned background motion scripts.
3. **Emergency Interlocking**: If a local script is stopped while motion is in flight, the runner automatically dispatches a `/api/emergency_stop` or `/api/axis_quick_stop` to guarantee machine safety.

### 4.4 UI/UX Layout & Controls Specification

The Scripting Panel header must present a clean, intuitive selector:

```svelte
<!-- Conceptual UI Layout for PyodideEditorPanel -->
<div class="flex items-center justify-between gap-4 p-3 border-b bg-card">
  <!-- Execution Mode Radio / Toggle Group -->
  <div class="flex items-center gap-2 bg-muted p-1 rounded-lg">
    <button 
      class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5"
      class:bg-background={executionMode === 'web'}
      class:shadow-sm={executionMode === 'web'}
      onclick={() => executionMode = 'web'}
    >
      <Globe class="size-3.5" />
      <span>Run on Web</span>
      <Badge variant="secondary" class="text-[10px] py-0 px-1">Safer for testing</Badge>
    </button>

    <button 
      class="px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5"
      class:bg-background={executionMode === 'local'}
      class:shadow-sm={executionMode === 'local'}
      onclick={() => executionMode = 'local'}
    >
      <Terminal class="size-3.5" />
      <span>Run Script (Local)</span>
      <Badge variant="outline" class="text-[10px] py-0 px-1">Native Python</Badge>
    </button>
  </div>

  <!-- Action Controls -->
  <div class="flex items-center gap-2">
    {#if isRunning}
      <Button variant="destructive" size="sm" onclick={handleStop}>
        <Square class="size-4 mr-1 fill-current" /> Stop
      </Button>
    {:else}
      <Button variant={executionMode === 'web' ? 'default' : 'secondary'} size="sm" onclick={handleRun}>
        <Play class="size-4 mr-1 fill-current" />
        {executionMode === 'web' ? 'Run on Web' : 'Run Local'}
      </Button>
    {/if}
    <Button variant="ghost" size="sm" onclick={handleClearOutput}>
      <Trash2 class="size-4" />
    </Button>
  </div>
</div>
```

---

## 5. Security, Safety & Interlocking Requirements

1. **Safety Hierarchy**:
   - **Level 0 (Operator E-Stop)**: Physical hardware emergency stop always takes precedence over all software.
   - **Level 1 (Controller Safety Limits)**: The backend controller software independently enforces axis velocity, acceleration, jerk, and software position boundaries regardless of whether a script requested an invalid move.
   - **Level 2 (Execution Staging)**: Operators must be encouraged by the UI to run newly authored or AI-generated scripts in "Run on Web" mode first with the robot in simulation mode before running locally against live EtherCAT drives.
2. **Web Sandbox Constraints**:
   - Web Worker scripts run inside the browser's JavaScript sandbox.
   - They cannot read arbitrary host filesystem files outside the browser or virtual mount.
   - Network requests from Pyodide are subject to browser CORS and the SvelteKit proxy route rules.
3. **Local Runner Security**:
   - Local script execution must only run scripts located on permitted local storage or explicitly confirmed by the operator.
   - Scripts are executed under the user account running the HMI / controller daemon, avoiding elevated `sudo` privileges unless strictly required for real-time EtherCAT raw sockets.

---

## 6. Implementation Roadmap & Verification Plan

### Phase 1: Client Library & Server URL Resolution
- [ ] Update `svui/static/pymodules/arc.py` with dynamic `_resolve_server_url()`.
- [ ] Synchronize `backend_resources/adeeb_robotics_controller_dummy/arc.py` to match.
- [ ] Verify that running `python3 pack_expo_demo.py` directly from a local terminal succeeds without syntax or import errors.

### Phase 2: Disk Path Loading in Script Editor
- [ ] Add the disk path toolbar to `svui/src/lib/components/panels/pyodide/pyodide-editor-panel.svelte`.
- [ ] Implement file picker via `<input type="file" />` and Tauri dialog bridge.
- [ ] Add preset dropdown for example scripts (`pack_expo_demo.py`, etc.).
- [ ] Add dirty state tracking and file reload capability.

### Phase 3: Dual Execution Engine (Web vs Local)
- [ ] Add execution mode selector (`Run on Web` vs `Run Script (Local)`) to the editor UI.
- [ ] Implement `localScriptRunner.service.ts` to manage native session lifecycle and stream terminal output.
- [ ] Implement backend/Tauri process spawn bridge with signal handling (`SIGINT` / `SIGKILL`).
- [ ] Connect "Stop" button to cancel the active runner (Worker termination for Web, process kill + motion halt for Local).

### Phase 4: Verification & Acceptance Testing
- **Test 4.1 (Web Simulation Test)**: Put controller in simulation mode. Load `pack_expo_demo.py`. Click "Run on Web". Verify 3D digital twin moves in real time, terminal logs cycle completions, and clicking "Stop" cleanly halts execution.
- **Test 4.2 (Local Direct Test)**: Start local dummy backend. Open `pack_expo_demo.py` via disk path. Click "Run Script (Local)". Verify native python session starts, logs unbuffered output to the UI terminal, and exits with code 0.
- **Test 4.3 (Zero-Change Portability Test)**: Verify that the exact same file content executes in both Test 4.1 and Test 4.2 without changing any code or server IP definitions.
- **Test 4.4 (Disk Path Reload Test)**: Modify script on disk using external editor. Click "Reload" in the UI. Confirm editor refreshes with updated content.
