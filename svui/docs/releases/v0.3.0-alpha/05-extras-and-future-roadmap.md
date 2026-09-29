# 05. Extras & Advanced Architecture Roadmap

**Status:** Technical Design & Staged Implementation  
**Release Target:** v0.3.0-alpha (Staged: Days 4–5 & Post-Freeze)  
**Modules Affected:** `src/lib/api/telemetry.api.ts`, `src/lib/stores/controller/runtime/status.svelte.ts`, `src/routes/+page.svelte`, `e2e/`, `backend_resources/adeeb_robotics_controller_dummy/`

---

## 1. Extra 1: Server-Sent Events (SSE) Fast Telemetry Pipeline

### 1.1. Current Bottleneck: 5 Hz HTTP Polling
In the current implementation (`runtime.svelte.ts`), telemetry relies on `setInterval` executing `GET /get_status_inst` every $200\,\text{ms}$ in production ($5\,\text{Hz}$). This induces:
- High HTTP overhead (repeated header exchanges, TCP handshakes/keep-alive checks).
- Inherent frame jitter in the Three.js 3D viewport, where visual rendering ideally synchronizes at $30\text{–}60\,\text{Hz}$.
- Unnecessary server CPU load processing independent request pipelines.

### 1.2. SSE Architecture Design
Server-Sent Events (SSE) provide an optimal, unidirectional HTTP/text-stream protocol for telemetry without the complexity of bidirectional WebSockets:

```
[ ARC Backend (Rocket) ]
         |
         |  HTTP GET /telemetry/stream (Keep-Alive, text/event-stream)
         v
[ SVUI Frontend (EventSource) ]
         |
         +--> 'position' event (30-50 Hz)  --> 3D Renderer (Direct Tick)
         |
         +--> 'drive_state' event (10 Hz)  --> CANopen Drive Indicators
         |
         +--> 'alarm' event (On Change)    --> Toast / Syslog / E-Stop
```

### 1.3. Backend Endpoint: `GET /telemetry/stream`
Rocket 0.5 provides native asynchronous stream responses via `rocket::response::stream::EventStream`:

```rust
#[get("/telemetry/stream")]
pub fn telemetry_stream(arc: &State<Arc<Mutex<controller::ARC>>>) -> EventStream![] {
    EventStream! {
        let mut interval = tokio::time::interval(Duration::from_millis(25)); // 40 Hz
        loop {
            interval.tick().await;
            let status = get_status_data(&arc);
            yield Event::json(&status).event("telemetry");
        }
    }
}
```

### 1.4. Frontend Client Implementation
In `src/lib/stores/controller/runtime/status.svelte.ts`:

```typescript
export class TelemetryStreamClient {
  private eventSource: EventSource | null = null;
  private fallbackInterval: number | null = null;

  public connect(url: string = '/api/telemetry/stream'): void {
    if (this.eventSource) return;

    this.eventSource = new EventSource(url);

    this.eventSource.addEventListener('telemetry', (e) => {
      const data: StatusData = JSON.parse(e.data);
      controllerStatus.updateStatus(data);
    });

    this.eventSource.onerror = (err) => {
      logger.warn('SSE stream disconnected, falling back to HTTP polling', err);
      this.disconnect();
      this.startFallbackPolling();
    };
  }

  public disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    if (this.fallbackInterval) {
      clearInterval(this.fallbackInterval);
      this.fallbackInterval = null;
    }
  }

  private startFallbackPolling(): void {
    startPositionTracking(); // Fallback to 5 Hz HTTP polling
  }
}
```

---

## 2. Extra 2: UI Component Docking & Undocking Architecture

### 2.1. The Need for Modular Layouts in Industrial HMIs
In machine operation environments, operators frequently require custom screen arrangements:
- Jogging controls positioned beside a live camera feed.
- 3D visualizer expanded full-screen with Jog floating as an overlay.
- Python scripting console detached onto a secondary physical monitor on multi-head Tauri workstations.

### 2.2. Docking Architecture Specification
We design a decoupled panel manager supporting three operational states:

```
+-------------------------------------------------------------------------------+
|  PANEL DOCKING STATES                                                         |
+-------------------------------------------------------------------------------+
|  1. DOCKED (Default):                                                         |
|     Rendered inside Resizable.Pane in +page.svelte (Left Sidebar).            |
|                                                                               |
|  2. FLOATING OVERLAY:                                                         |
|     Detached from sidebar into a draggable, resizable modal overlay over      |
|     the 3D canvas (using Pointer Events + CSS transform).                     |
|                                                                               |
|  3. POP-OUT WINDOW (Tauri Native / Web Window):                              |
|     Tauri: WebviewWindow::builder("jog", "/popout/jog").build()               |
|     Web: window.open('/popout/jog', '_blank', 'width=480,height=640')         |
+-------------------------------------------------------------------------------+
```

### 2.3. Panel Manifest & State Store
In `src/lib/stores/system/ui.svelte.ts`:

```typescript
export interface PanelLayoutState {
  id: 'jog' | 'settings' | 'scripting' | 'ethercat' | 'server_state';
  mode: 'docked' | 'floating' | 'popout';
  position?: { x: number; y: number };
  size?: { width: number; height: number };
}

let _panelStates = $state<Record<string, PanelLayoutState>>({
  jog: { id: 'jog', mode: 'docked' },
  scripting: { id: 'scripting', mode: 'docked' },
  settings: { id: 'settings', mode: 'docked' }
});

export function setPanelMode(id: string, mode: 'docked' | 'floating' | 'popout') {
  if (_panelStates[id]) _panelStates[id].mode = mode;
}
```

---

## 3. Extra 3: CANopen (CiA 402) Drive State Machine Alignment

### 3.1. Background: Beyond Boolean `servo_on`
The controller backend currently surfaces a primitive boolean flag `servo_on: boolean`. In real-world EtherCAT networks running CoE (CAN Application Protocol over EtherCAT), servo drives follow the standardized **CiA 402 Drive and Motion Control profile** (IEC 61800-7-201). 

Representing this purely as `true/false` hides critical diagnostic states, such as `Quick Stop Active`, `Fault Reaction Active`, and `Switch On Disabled`.

### 3.2. Standard CiA 402 State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> NotReadyToSwitchOn
    NotReadyToSwitchOn --> SwitchOnDisabled: Auto Transition
    SwitchOnDisabled --> ReadyToSwitchOn: Shutdown (0x0006)
    ReadyToSwitchOn --> SwitchedOn: Switch On (0x0007)
    SwitchedOn --> OperationEnabled: Enable Operation (0x000F)
    OperationEnabled --> SwitchedOn: Disable Operation (0x0007)
    OperationEnabled --> QuickStopActive: Quick Stop (0x0002)
    QuickStopActive --> SwitchOnDisabled: Disable Voltage (0x0000)
    OperationEnabled --> Fault: Drive Error
    SwitchedOn --> Fault: Drive Error
    ReadyToSwitchOn --> Fault: Drive Error
    Fault --> SwitchOnDisabled: Fault Reset (0x0080)
```

### 3.3. Statusword (Object 0x6041) Bit Mask Decoding

The backend will expose the raw 16-bit EtherCAT drive statusword (or decoded enum). The frontend decodes the CiA 402 state using standard bitwise masks:

```typescript
export type CiA402State = 
  | 'NotReadyToSwitchOn'
  | 'SwitchOnDisabled'
  | 'ReadyToSwitchOn'
  | 'SwitchedOn'
  | 'OperationEnabled'
  | 'QuickStopActive'
  | 'FaultReactionActive'
  | 'Fault';

export function decodeCiA402State(statusword: number): CiA402State {
  const mask = statusword & 0x006F; // Mask bits: 0, 1, 2, 3, 5, 6
  switch (mask) {
    case 0x0000:
    case 0x0020: return 'NotReadyToSwitchOn';
    case 0x0040:
    case 0x0060: return 'SwitchOnDisabled';
    case 0x0021: return 'ReadyToSwitchOn';
    case 0x0023: return 'SwitchedOn';
    case 0x0027: return 'OperationEnabled';
    case 0x0007: return 'QuickStopActive';
    case 0x000F:
    case 0x002F: return 'FaultReactionActive';
    case 0x0008:
    case 0x0028: return 'Fault';
    default:     return 'SwitchOnDisabled';
  }
}
```

### 3.4. UI Mapping: State Pills & Safe Transitions
In `AxisJogTab.svelte` and `ethercat.svelte`:
- Each axis displays its real-time CiA 402 state as a color-coded badge:
  - `OperationEnabled` $\rightarrow$ Green badge (`OPERATIONAL`).
  - `ReadyToSwitchOn` / `SwitchedOn` $\rightarrow$ Amber badge (`STANDBY`).
  - `QuickStopActive` $\rightarrow$ Orange badge (`QUICK STOP`).
  - `Fault` $\rightarrow$ Red blinking badge (`FAULT`).
  - `SwitchOnDisabled` $\rightarrow$ Gray badge (`DISABLED`).
- Drive control buttons explicitly trigger standard transitions:
  - **Enable:** Sends `Shutdown` (0x0006) $\rightarrow$ `Switch On` (0x0007) $\rightarrow$ `Enable Operation` (0x000F).
  - **Disable:** Sends `Disable Voltage` (0x0000).
  - **Quick Stop:** Sends `Quick Stop` (0x0002).
  - **Fault Reset:** Sends `Fault Reset` (0x0080).

---

## 4. Extra 4: Automated Testing & Playwright E2E Suite

### 4.1. Resolving `svelte-check` Diagnostic Failures
Before launching Playwright, the 19 existing TypeScript/Svelte diagnostics discovered during our deep scan must be cleared:
1. `CoeValueDialog.svelte`: Move `export type CoeDialogInit` into `<script module lang="ts">` per Svelte 5 requirements.
2. `syslog-demo/+page.svelte`: Provide explicit typing `let messages: SyslogMessage[] = []`.
3. `static_model/+page.svelte`: Correct deprecated `roboVizStore.partOrientations()` to current reactive model getters.
4. `kuka-test/+page.svelte`: Replace self-closing `<canvas bind:this={canvas} />` with `<canvas bind:this={canvas}></canvas>`.

---

### 4.2. Testing External Robot APIs in E2E Suites: Industry Architecture Comparison
When automating browser and HMI interfaces that control physical machinery or complex microservices (`http://127.0.0.1:55000`), E2E suites cannot safely or deterministically interact with live hardware. Four primary architectural patterns exist in modern engineering:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ E2E External API Testing Strategies                                         │
├──────────────────────┬────────────────────────┬─────────────────────────────┤
│ Strategy             │ Where it intercepts    │ Best Used For               │
├──────────────────────┼────────────────────────┼─────────────────────────────┤
│ 1. Browser Routing   │ In-Browser (Playwright │ UI edge cases, fault tests, │
│    (`page.route()`)  │ network interception)  │ fast PR CI checks           │
├──────────────────────┼────────────────────────┼─────────────────────────────┤
│ 2. Dedicated Mock    │ External process       │ Testing full stack without  │
│    Server (MSW/Mock) │ (`127.0.0.1:55000`)    │ hardware or real controller │
├──────────────────────┼────────────────────────┼─────────────────────────────┤
│ 3. Record & Replay   │ Network boundary       │ Realistic payload snapshot  │
│    (HAR / VCR)       │ (recorded HTTP traces) │ without writing fixtures    │
├──────────────────────┼────────────────────────┼─────────────────────────────┤
│ 4. Ephemeral Dummy   │ Real compiled backend  │ True integration, release   │
│    Backend           │ (`adeeb_dummy` binary) │ qualification, sanity tests │
└──────────────────────┴────────────────────────┴─────────────────────────────┘
```

#### Detailed Trade-Off Matrix

| Metric | 1. Browser Route Interception (`page.route`) | 2. Dedicated Standalone Mock Server | 3. Record & Replay (HAR / VCR) | 4. Ephemeral Dummy Backend (`cargo run`) |
| :--- | :--- | :--- | :--- | :--- |
| **Execution Speed** | Sub-second, zero network latency | Fast (~5–10ms per call) | Fast (~5ms per call) | Moderate (depends on polling delays) |
| **Determinism & Flakiness**| 100% deterministic, 0% flaky | Highly deterministic | Brittle on dynamic fields (`cmd_idx`) | Subject to timing and state accumulation |
| **Fault Injection** | Trivial (instant 503, E-Stop, malformed JSON) | Requires test-hook endpoints | Difficult (pre-recorded static paths) | Difficult (requires mock server code edits) |
| **Infrastructure Overhead** | None (runs inside Playwright process) | Low (Node or Python process) | Low (static `.har` files) | High (requires Rust toolchain / Docker in CI) |
| **Backend Contract Fidelity**| Low (drifts if backend schema changes) | Medium (drifts if mock isn't updated) | High (captured from real backend) | **Highest** (tests identical binary used in dev) |

---

### 4.3. Adopted Strategy: Two-Tier Hybrid Architecture
To balance developer velocity on pull requests with release safety for physical robots, SVUI adopts a **Two-Tier Testing Strategy**:

```
+-----------------------------------------------------------------------------------+
|                        TWO-TIER E2E TESTING ARCHITECTURE                          |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  TIER 1: Fast PR CI Suite (Playwright page.route)                                 |
|  - Scope: Visual regressions, Jog controls, Config forms, Error alerts, Modals.   |
|  - Backend: Completely mocked in-browser via Playwright page.route().             |
|  - Target: < 60 seconds total run time, zero flakiness, runs on every PR commit.  |
|                                                                                   |
|  TIER 2: Nightly & Release Integration (Compiled Rust Dummy Backend)              |
|  - Scope: Real HTTP transport, CORS headers, dynamic cmd_idx polling, YAML save.  |
|  - Backend: Ephemeral adeeb_robotics_controller_dummy running on 127.0.0.1:55000.  |
|  - Target: Verifies full client-server handshake before releasing v0.3.0-alpha.   |
+-----------------------------------------------------------------------------------+
```

---

### 4.4. Playwright Configuration & Route Mocking Fixtures

Install dependencies:
```bash
pnpm add -D @playwright/test
```

#### `playwright.config.ts`:
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'pnpm dev',
    port: 5173,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } }
  ],
});
```

#### Reusable Robot Fixture (`e2e/fixtures.ts`):
```typescript
import { test as base, type Page } from '@playwright/test';

export interface RobotTestOptions {
  activeConfigFileName?: string;
  simulateFault?: number; // MotnErr code (e.g. 0x1028)
}

export const test = base.extend<{ mockRobot: (options?: RobotTestOptions) => Promise<void> }>({
  mockRobot: async ({ page }, use) => {
    const setupMocks = async (options: RobotTestOptions = {}) => {
      // Mock /get_config
      await page.route('**/get_config', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            axes: [
              { min_pos: -170, max_pos: 170, linear: false },
              { min_pos: -120, max_pos: 120, linear: false },
              { min_pos: -170, max_pos: 170, linear: false },
              { min_pos: -120, max_pos: 120, linear: false },
            ],
            groups: [{ model: 'Adeeb-D1000Z' }],
          }),
        });
      });

      // Mock /get_config_files
      await page.route('**/get_config_files', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(['delta_config.yml', 'kuka_config.yml']),
        });
      });

      // Mock Command RPC: POST -> return cmd_idx
      await page.route('**/axis_move_pos', async (route) => {
        if (route.request().method() === 'POST') {
          const body = JSON.parse(route.request().postData() || '{}');
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ cmd_idx: body.cmd_idx || 101, rslt: 0xffff, done: false }),
          });
        }
      });

      // Mock Command Polling: GET /endpoint/:cmd_idx
      await page.route('**/axis_move_pos/*', async (route) => {
        const rslt = options.simulateFault ?? 0;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ done: true, rslt }),
        });
      });
    };

    await use(setupMocks);
  },
});

export { expect } from '@playwright/test';
```

---

### 4.5. The 4 Critical E2E Test Flows with Fault Injection

#### Flow 1: Jog Panel Manual Motion (`e2e/jog-workflow.spec.ts`)
- **Given:** App loads with `mockRobot()`.
- **When:** Operator navigates to Jog Panel, enables Axis 0 servo, and clicks Step Up ($+1^\circ$).
- **Then:** Verified that `POST /axis_servo_on` and `POST /axis_move_rel` are dispatched with `{ axs_idx: 0 }`.
- **And:** Position display updates to reflect new angle.

#### Flow 2: Configuration Save & Validation (`e2e/config-save.spec.ts`)
- **Given:** Operator opens Settings $\rightarrow$ Axes Config.
- **When:** Operator sets inverted limits (`min_pos = 100`, `max_pos = 50`).
- **Then:** Inline validation banner appears, and "Save" button is disabled.
- **When:** Values are corrected (`min_pos = -50`, `max_pos = 100`) and saved.
- **Then:** Dialog closes and dirty state indicator disappears.

#### Flow 3: Safety Emergency Stop (`e2e/estop-safety.spec.ts`)
- **Given:** Axis motion command in progress.
- **When:** Operator clicks the primary E-Stop button.
- **Then:** `POST /emergency_stop` dispatches instantly with zero queue delay.
- **And:** All motion buttons transition to disabled locked state with red alert banner.

#### Flow 4: Connection Disconnect & Recovery (`e2e/connection-recovery.spec.ts`)
- **Given:** App connected and polling status.
- **When:** Backend returns 503 / Network Timeout on `**/get_status_inst`.
- **Then:** Disconnected banner surfaces within $10\,\text{s}$ without crashing.
- **When:** Backend recovers with 200 OK.
- **Then:** App reconnects automatically and telemetry resumes.

---

### 4.6. CI Orchestration: Running the Ephemeral Rust Dummy Backend
For Tier 2 integration runs in GitHub Actions, the compiled Rust dummy backend is spawned as a background service:

```yaml
# .github/workflows/e2e-integration.yml
name: E2E Integration Suite

on:
  push:
    branches: [release/v0.3.0-alpha, main]
  schedule:
    - cron: '0 2 * * *' # Nightly run

jobs:
  e2e-dummy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: 'pnpm'

      - name: Build & Run ARC Dummy Backend
        run: |
          cd backend_resources/adeeb_robotics_controller_dummy
          cargo run --release &
          echo "Waiting for dummy backend on port 55000..."
          timeout 60 bash -c 'until curl -s http://127.0.0.1:55000/get_sw_version; do sleep 1; done'

      - name: Install Dependencies
        run: |
          cd svui
          pnpm install --frozen-lockfile
          pnpm exec playwright install --with-deps chromium

      - name: Run Playwright Live Integration Tests
        run: |
          cd svui
          pnpm exec playwright test --config=playwright.live.config.ts

