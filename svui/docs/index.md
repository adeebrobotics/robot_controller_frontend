# Adeeb Robot Controller UI

## Project Overview

A Svelte 5 + SvelteKit frontend for controlling Adeeb robotic systems. Communicates with a Python/FastAPI backend on `127.0.0.1:55000` over HTTP. Provides manual jog control, real-time 3D visualization, configuration management, EtherCAT slave management, and an embedded Python scripting environment.

Supported robot models:
- `Adeeb-D1000Z` — Delta (parallel kinematics), 3 axes + optional RZ
- `KUKA-LBR-iiwa-14-R820` — Serial DH, 7 axes

## Architecture

The application is organized in four layers:

```
Components (Svelte)
  → Stores (Svelte 5 runes: system, controller, roboViz)
    → Services (singletons: MotionService, JogService, etc.)
      → API Layer (BaseApi, ServerApi, apiStore)
        → Backend (Python/FastAPI, 127.0.0.1:55000)
```

Components read from stores and dispatch actions through services. Services call the API layer. The API layer handles HTTP communication with the backend using a POST-to-init, GET-to-poll pattern.

## Command Execution

Non-trivial commands use a polling pattern. The client sends `POST /endpoint` with a `cmd_idx` in the payload. The server acknowledges with `done: false`. By default, the client polls `GET /endpoint/{cmd_idx}` every 50ms for up to 40 attempts (~2 seconds of polling, excluding HTTP time). `requestOp` is an exception: it polls every 5 seconds for up to 20 attempts (100 seconds of polling) to allow EtherCAT slaves to enter OP.

The API store has a 60-second master timeout from the first pending request. This circuit breaker is the authoritative limit on continuous pending API work, including the longer `requestOp` polling deadline: it can abort that command after 60 seconds and disables server communication until the user resets server state. Ordinary HTTP requests are expected to take under 100ms; polling intervals for long operations are currently conservative and can be tuned as backend cycle latency is measured.

## State Management

Stores use Svelte 5 runes (`$state`, `$derived`). Legacy `writable`/`derived` stores remain in `syslog` and `jogService`. Each store is created by a factory function and exported as a singleton:

```ts
function createXxxStore() { /* ... */ }
export const xxx = createXxxStore();
```

The `controllerStore` is a composite facade over 12 sub-stores (config, axis, group, camera, conveyor, container, part, cycle, ethercat, ethernet, status, validation).

## 3D Visualization

`Viz3dRenderer` manages a single Three.js scene with `OrbitControls`. Robot models implement the `RobotModel` interface, which provides `getObject3D()` for the scene graph and `getPartOrientations(position)` for kinematic transforms. Models are stateless — position is owned by the `controllerStatus` store and passed to the model on each update.

## Python Scripting

Python code runs in a Pyodide WASM runtime inside a Web Worker (`/pyodide-worker.mjs`). The `PyodideWorkerService` sends code to the worker and receives streamed stdout/stderr output. Execution is cancelled by terminating the worker entirely.

## Documentation Structure

This documentation follows the Diátaxis framework. Reference documentation is in `docs/reference/`. Explanation of architectural decisions and design rationale is in `docs/explanation/`.

### v1.0 industrial integration

- [Industrial HMI comparison — v1.0](./v1.0/industrial-hmi-comparison.md) — compare `svui` with ctrlX, TwinCAT HMI, CODESYS WebVisu, WebIQ, voraus, and Wandelbots NOVA; choose between local robot HMI, plant HMI, or a combined architecture.

```
docs/
├── index.md                   # This file
├── docs_plan.md               # Planned documentation structure
│
├── reference/                 # Types, schemas, APIs
│   ├── api-types.md           # Core API response types
│   ├── api-category-types.md  # Axis, group, conveyor, container, COE types
│   ├── telemetry-types.md     # Status polling data types
│   ├── controller-config-schema.md  # Controller configuration schema
│   ├── robot-model-types.md   # Robot model interfaces
│   ├── server-api.md          # Server API endpoint index
│   ├── store-apis.md          # Store public APIs
│   ├── error-codes.md         # Error codes and recovery
│   ├── pyodide-protocol.md    # Python worker message protocol
│   └── interval-config.md     # Update interval configuration
│
├── v1.0/                      # Versioned proposals and product positioning
│   └── industrial-hmi-comparison.md      # HMI and industrial-platform comparison
│
└── explanation/               # Architecture, design rationale
```

Existing design notes in `docs/architecture/` and `docs/impl_details/` are preserved as historical reference.
