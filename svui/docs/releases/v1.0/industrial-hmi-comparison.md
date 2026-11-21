# Industrial HMI comparison for Adeeb svui — v1.0

**Status:** explanation and positioning document  
**Version:** 1.0  
**Updated:** 2026-09-05

## Purpose

This document positions `svui` against industrial automation platforms and web HMIs that an integrator may already use. It is intended to answer three questions:

1. Which responsibilities belong in `svui`, in the Adeeb controller, or in a plant-level HMI?
2. How can Adeeb be connected to Bosch Rexroth ctrlX OS, Beckhoff TwinCAT, CODESYS, WebIQ, voraus, or Wandelbots systems?
3. What is gained or lost when `svui` is replaced by another HMI layer?

This is an architectural comparison, not a product-certification or procurement statement. Vendor features, protocols, licenses, and security capabilities change by product edition and release; an integrator must confirm the selected version and contract.

## Executive summary

`svui` is best understood as a **robot-centric engineering and operator HMI** rather than a complete plant SCADA, safety controller, or motion runtime. In this repository it is a Svelte 5/SvelteKit application packaged with Tauri. It connects to a Python/FastAPI server over HTTP, supports simulation, presents a Three.js robot view, exposes jog and configuration panels, runs Python through Pyodide in a Web Worker, and provides lazy CoE/EtherCAT inspection.

That focus gives `svui` a strong fit for:

- commissioning a robot and its configuration;
- inspecting and diagnosing the robot's EtherCAT network;
- jogging and visualising robot-specific motion;
- experimenting with repeatable scripts without installing a separate IDE;
- shipping the same interface as a browser application or a small desktop package.

It does **not** make a browser HMI a replacement for:

- a safety PLC, safety motion function, or hardwired emergency-stop circuit;
- a deterministic fieldbus and servo loop;
- validated production authorization and role management;
- a plant-wide alarm, historian, MES, or fleet system.

A practical integration strategy is therefore to keep the controller and safety functions authoritative, expose a narrow authenticated API, and let `svui` or a standard HMI consume that API. The HMI should issue bounded commands and display state; it should not be the component that makes a safety decision.

## What is actually in this repository

The current documentation identifies the following `svui` boundary:

```text
Svelte 5 components
  -> Svelte stores and services
    -> HTTP API layer
      -> Python/FastAPI backend at 127.0.0.1:55000
        -> robot runtime, configuration, and EtherCAT resources
```

Important implementation details for this comparison are:

- non-trivial operations use a `POST` to start work and a `GET` poll until `done`;
- the UI has jog, status, settings, 3D visualisation, scripting, logs, and EtherCAT/CoE panels;
- Python execution uses Pyodide in `/pyodide-worker.mjs`; cancellation terminates the worker;
- the UI currently documents `Adeeb-D1000Z` delta kinematics and a KUKA LBR iiwa serial model;
- Tauri packages the same web UI for Windows, macOS, and Linux.

The supplied comparison brief describes a separate or future Rust controller. This document does not silently change the repository's current description: where a Rust controller is desired, it is treated as a compatible implementation of the same controller/API boundary. The transport and safety conclusions remain the same.

## Boundary model

The most useful comparison is by responsibility rather than by brand:

| Responsibility | Adeeb controller / runtime | `svui` or plant HMI | Safety system |
| --- | --- | --- | --- |
| Servo loop, EtherCAT cyclic traffic, homing, limits | Authoritative | Observe and request | May supervise or remove torque |
| Delta forward/inverse kinematics | Authoritative | Show targets and feedback; optionally preview | Enforce safe limits independently |
| Configuration validation | Authoritative schema and runtime checks | Edit and present | Validate safety-relevant changes separately |
| Jog and program requests | Accept, validate, queue, and execute | Present controls and send requests | Gate motion enable and safe states |
| Alarm and status display | Publish structured state | Render, filter, acknowledge where permitted | Own safety faults and reset rules |
| CoE diagnostics | Mediate access and enforce policy | Browse and request reads/writes | Prevent unsafe writes and require authorization |
| Scripting | Execute in a controlled runtime or reject | Edit, run, stream output | Never rely on browser scripting for safety |
| E-stop | Report status; stop motion through the approved safety path | Offer a UI affordance where appropriate | Physical/safety-rated function is authoritative |

The controller should remain safe if the HMI is closed, disconnected, stale, or compromised. An HMI request is an intent, not proof that the requested motion is safe.

## Comparison at a glance

The table compares the role each system commonly plays. A blank or qualified cell means that the capability depends on a separately purchased product, runtime, gateway, or integrator implementation.

| System | Primary role | HMI approach | Integration surface | Robot/kinematics fit | Scripting and extensibility | Main trade-off versus `svui` |
| --- | --- | --- | --- | --- | --- | --- |
| **Adeeb `svui`** | Robot-centric operator and engineering HMI | Svelte 5/SvelteKit, Three.js, Tauri | Adeeb HTTP API; controller-owned runtime; optional gateway | Native Adeeb delta model in the UI/controller contract; custom models can be added | Pyodide in a Worker for Python; TypeScript UI; backend remains authoritative | Less plant-wide functionality and less pre-certified industrial platform infrastructure |
| **Bosch Rexroth ctrlX OS / ctrlX AUTOMATION** | Modular automation platform and app ecosystem | Web applications and platform-specific HMI products | ctrlX Data Layer APIs and platform services; exact protocol depends on the app | Strong when motion is implemented through the ctrlX engineering/runtime stack; Adeeb kinematics remain an external service unless implemented there | App/runtime extensibility; use the supported SDK and Data Layer interfaces | More integrated plant/automation services, but more platform coupling and product-specific deployment work |
| **Beckhoff TwinCAT HMI** | Web HMI for TwinCAT automation | Browser-based TwinCAT HMI Server/client | HMI server and Beckhoff communication paths such as ADS; OPC UA or a gateway can be used when exposed | Excellent for TwinCAT-managed axes and PLC motion; Adeeb motion is an external API unless mapped | JavaScript/HTML components and server-side extensions; do not expose ADS directly to an untrusted browser | Familiar Beckhoff integration, but custom Adeeb panels need a maintained bridge and TwinCAT engineering setup |
| **CODESYS WebVisu** | PLC visualization served by a CODESYS runtime | WebVisu client served by the controller/runtime | CODESYS variables and runtime visualization configuration | Good for motion controlled by the CODESYS application; custom delta math must be implemented and validated in that application or a service | PLC languages and visualization scripting depend on the runtime/product | Efficient for CODESYS cells, but it is not a drop-in replacement for `svui`'s 3D, CoE browser, or Pyodide workflow |
| **WebIQ** | Vendor-neutral web HMI/SCADA-style visualization | HTML5/web HMI with reusable components | OPC UA and other connectors depend on the installed edition and configuration | Depends on the connected controller; kinematics are usually represented as data, not owned by the HMI | Web technologies and platform extensions, subject to product boundaries | Better plant visualization and multi-machine dashboards; robot-specific low-level tooling must be rebuilt |
| **voraus platform / voraus.core** | IT-native, multi-vendor automation runtime | Companion operator and engineering surfaces | Use the versioned Open API and supported adapters; verify Python/OPC UA availability for the target release | Potentially strong for a multi-vendor cell, but Adeeb's delta solver remains an external capability unless ported | Python/Rust-oriented platform claims are product-specific; confirm execution and deployment model | Strong orchestration and portability claims, with commercial platform dependency and integration validation |
| **Wandelbots NOVA OS** | Robot-agnostic robot-cell platform and fleet API | NOVA web/API tooling and custom clients | Versioned REST/API surfaces and NOVA services | Strong for supported industrial robot fleets; a parallel delta requires a supported integration or external Adeeb controller | Use the supported NOVA API/SDK; do not assume arbitrary Python packages can run inside Pyodide | Good fleet abstraction, but it does not automatically provide Adeeb's CoE diagnostics or delta-specific HMI |

### How to read the table

These products are not all direct competitors. `svui` combines a robot-specific HMI, an engineering diagnostic surface, and a lightweight desktop shell. TwinCAT HMI and CODESYS WebVisu are primarily HMI layers inside their respective automation ecosystems. ctrlX OS, voraus, and NOVA cover larger runtime or orchestration concerns. WebIQ is closer to a general web HMI/SCADA surface.

The comparison should therefore be made against the **integration job**:

- choose `svui` when robot-specific depth and low-level commissioning matter most;
- choose the incumbent platform HMI when plant-wide consistency, installed-base support, and vendor lifecycle matter most;
- combine them when the plant HMI should supervise the cell while `svui` remains the engineering and service tool.

## Technical prerequisites

### Browser scripting and WebAssembly

WebAssembly can make native-language code available to a browser, but “compiled to WASM” is not equivalent to “safe industrial control.” A language/runtime must fit the browser's execution model, available imports, memory model, packaging, and licensing. WASI APIs are not the same as unrestricted operating-system APIs, and browser code still needs an explicit bridge to reach the controller.

The current `svui` pattern is sound for UI responsiveness:

```text
Svelte main thread
  -> postMessage()
Pyodide module Worker
  -> stdout/stderr and result messages
Controller API gateway
  -> authenticated, validated command
```

A Worker keeps long-running Python work off the main UI thread, and terminating the Worker provides a hard client-side cancellation mechanism. It does not provide all of the guarantees an industrial runtime needs:

- it does not make arbitrary code safe to run;
- it does not revoke a command already sent to a controller;
- it does not enforce CPU, memory, network, or API quotas by itself;
- it does not replace authentication, authorization, audit logging, or safety validation;
- it does not guarantee deterministic timing.

If Rust or C++ scripting is added, compile each runtime/module for a deliberately limited interface and run it in a dedicated Worker or service. Expose high-level, bounded operations such as `move_to`, `read_status`, and `wait_until`, not raw access to servo timing or safety functions. The controller must validate every request again.

Pyodide's official Worker guidance supports the responsiveness model used here: Python runs in a separate global context and cannot directly manipulate the DOM. The browser's WebAssembly APIs also support streaming compilation, but deployment still needs version pinning, integrity checks, caching, and a clear offline policy for a factory network.

### Delta kinematics and description formats

URDF is tree-oriented. A Delta robot has parallel branches and closed-loop constraints, so a plain serial-chain URDF is not a complete native representation of its mechanism. Common approaches are:

1. keep a tree approximation for visualisation and use a dedicated Delta forward/inverse solver;
2. break the loop in a model and add mimic/custom constraints, while documenting the approximation;
3. use a physics/kinematics engine that explicitly supports constraints;
4. use a description/runtime format designed for the chosen simulator and maintain an adapter to the controller model.

MuJoCo's documentation is a useful reference for the third approach: it models generalized coordinates and equality constraints, including loop joints. That is appropriate for simulation, but it does not remove the need to validate the real robot's geometry, singularities, limits, calibration, and numerical behavior in the controller.

For `svui`, the clean separation is:

```text
Robot configuration (radii, leg lengths, offsets, limits)
  -> controller's authoritative Delta solver
  -> world/axis status and command API
  -> stateless 3D RobotModel for visualisation
```

The 3D model should not become a second source of truth for motion safety. It may preview a target, but the controller decides whether a target is reachable and permitted.

## Integration patterns

### Pattern A — `svui` as the local robot HMI

```text
Operator
   |
   v
svui (browser or Tauri)
   | authenticated HTTP API
   v
Adeeb controller / API gateway
   |--------------------|
   v                    v
EtherCAT and motion   simulation/runtime state
```

Use this pattern for commissioning, service, robot-specific operation, and simulation. Keep the controller on the machine-side network and make the API explicit about command state, timeouts, alarms, and authorization.

### Pattern B — standard plant HMI plus Adeeb service

```text
Plant HMI / SCADA / Node-RED
          |
          | OPC UA, REST, MQTT, or vendor gateway
          v
     Adeeb API gateway
          |
          v
  Adeeb controller -> EtherCAT -> drives and I/O
```

The plant HMI should consume normalized values such as `robot.state`, `robot.position`, `robot.alarm`, `cycle.count`, and `command.status`. It should not need to understand every internal CoE object or the controller's POST-and-poll implementation.

Keep `svui` available on a service laptop or local engineering station when technicians need the 3D view, full configuration editor, scripts, or low-level diagnostics.

### Pattern C — vendor platform as the supervisory host

For a vendor platform such as ctrlX OS or a TwinCAT IPC, host or proxy the Adeeb API within the platform's supported application/network model. Prefer same-origin or controller-side gateway communication where it simplifies authentication and CORS, but do not bypass network segmentation merely to remove a browser error. A reverse proxy is an integration convenience, not a security architecture.

The adapter should:

- translate vendor variables to a stable Adeeb namespace;
- preserve command IDs and completion/error states;
- prevent duplicate commands on reconnect;
- rate-limit writes and log the operator identity;
- expose health and version information;
- distinguish simulation from live hardware;
- make stale telemetry visible rather than presenting it as current.

## Platform notes

### Bosch Rexroth ctrlX OS and ctrlX Data Layer

ctrlX Data Layer is intended as a data and communication layer within the ctrlX ecosystem. For an Adeeb integration, use the supported Data Layer interfaces and the target release's API documentation rather than assuming that a browser can access every node directly. REST and WebSocket-style access may be available for different use cases; the exact node permissions, subscriptions, and transport should be checked for the installed version.

Recommended deployment:

- run an Adeeb adapter as a ctrlX app or on an approved adjacent service;
- map Adeeb status and commands to a versioned Data Layer namespace;
- let the ctrlX HMI consume those nodes;
- keep CoE writes behind a restricted service operation, not a generic plant-wide variable;
- use ctrlX's identity, certificates, and network policy where applicable.

Do not claim that a Data Layer connection alone provides real-time motion. It is a data broker/integration surface; cyclic motion and safety remain the responsibility of the appropriate runtime and safety components.

### Beckhoff TwinCAT HMI

TwinCAT HMI is a web-based HMI product in the Beckhoff ecosystem. In a standard TwinCAT cell, the HMI server and Beckhoff communication stack can expose PLC and motion state to a browser client. For an external Adeeb controller, the safest shape is:

```text
TwinCAT HMI client
   -> TwinCAT HMI server or integration service
      -> Adeeb API gateway
         -> Adeeb controller
```

Avoid putting raw ADS credentials or unrestricted controller endpoints in browser code. If OPC UA, MQTT, or a custom WebSocket gateway is used, map only the variables and commands required by the cell. Implement command acknowledgements and stale-data indicators; do not model an asynchronous Adeeb move as a single fire-and-forget Boolean.

TwinCAT HMI is a good choice when the rest of the cell is already engineered in TwinCAT and the operator needs one familiar screen. `svui` remains more capable for Adeeb-specific robot modelling, CoE exploration, and browser scripting.

### CODESYS WebVisu

CODESYS WebVisu serves a visualization of a CODESYS application to a browser. It is a natural fit when the PLC application already owns the cell state and motion sequence. An Adeeb controller can be represented as an external device/service, but the integration should be treated as a protocol adapter, not as a claim that WebVisu understands Delta kinematics.

A practical mapping is:

- CODESYS owns the cell sequence and interlocks;
- Adeeb owns robot kinematics and motion execution;
- CODESYS writes validated high-level requests;
- Adeeb publishes status, alarms, and completion;
- both sides have an explicit timeout and fault state.

If CODESYS must own the Delta solver, that is a separate engineering and validation project. It should not be inferred from the existence of a WebVisu screen.

### WebIQ and similar web HMI/SCADA products

A general web HMI is useful for a unified dashboard across robots, conveyors, vision, and safety PLC status. It is usually a better home than `svui` for plant-level trends, role-based screens, alarm aggregation, and multi-machine navigation.

The trade-off is depth. A general HMI will normally need custom work for:

- a live 3D Delta scene;
- robot-specific jog semantics;
- configuration schema editing;
- dynamic CoE object-dictionary discovery;
- a safe script editor and execution service.

Use OPC UA or a deliberate gateway namespace for normal plant data. Do not map the entire EtherCAT object dictionary into a plant dashboard by default; that increases the write surface and makes ownership unclear.

### voraus platform / voraus.core

voraus presents an IT-native, multi-vendor automation approach. It can be a strong supervisory or runtime option for integrators who want a common software layer over heterogeneous cells. The integration decision depends on the target release's runtime, API, hardware adapters, and deployment model.

For Adeeb, validate these points during a proof of concept:

- whether the target release exposes the needed API and data subscription model;
- whether Python, Rust, OPC UA, or another interface is supported in the deployed product, rather than only in marketing or development material;
- where the real-time boundary is located;
- how a Delta solver is packaged and versioned;
- how live/simulation state, permissions, and audit records are represented.

A good division is for voraus to orchestrate the cell while Adeeb remains the authoritative Delta motion service, unless the integrator intentionally ports and validates the solver inside the voraus runtime.

### Wandelbots NOVA OS

Current NOVA documentation describes NOVA OS as a robotics platform with REST/API documentation, cell configuration, fleet management, roles, and permissions. That makes it a plausible supervisory or fleet-level integration surface.

Do not assume that a browser Pyodide session can simply import a native NOVA SDK. Browser execution depends on whether the library is pure Python and browser-compatible, whether its dependencies can be packaged for Pyodide, and whether the API is reachable from the browser. The preferred design is:

```text
svui scripting Worker
   -> Adeeb/NOVA integration gateway
      -> authenticated NOVA API
         -> robot cell or fleet
```

The gateway can enforce scopes, convert scripts into approved trajectory requests, and provide a durable audit trail. A fleet platform should not be given unrestricted low-level EtherCAT access.

## Replacing `svui` with another HMI

### Benefits

- **Plant consistency:** operators can monitor Adeeb beside conveyors, vision, and safety PLCs.
- **Installed-base support:** the integrator can reuse existing TwinCAT, CODESYS, ctrlX, or SCADA conventions.
- **Central identity and audit:** the plant platform may already have users, roles, certificates, and audit pipelines.
- **Lifecycle ownership:** one platform team can maintain screens and deployment for many machines.
- **Fleet view:** plant and fleet systems can aggregate state across cells.

### Costs and lost capabilities

- **Engineering depth:** a standard HMI may not provide `svui`'s model-aware 3D visualisation, jog workflow, or configuration editor.
- **CoE diagnostics:** dynamic, low-level object-dictionary browsing is difficult to reproduce safely in a generic HMI.
- **Browser scripting:** a standard HMI usually does not provide a Pyodide Worker with the same interactive developer workflow. A server-side job runner is a safer replacement for production scripts.
- **Protocol translation:** the integration must preserve asynchronous command state, errors, cancellation, and reconnect behavior.
- **Vendor coupling:** platform runtimes, engineering tools, hardware support, and licensing become part of the deployment.
- **Resource profile:** the total footprint depends on the installed runtime and gateway; it is not valid to assume every vendor HMI is heavier or lighter than Tauri without measuring the target IPC.
- **3D work:** a generic HMI may require a custom WebGL component, an embedded `svui` route, or a separate engineering application.

### Security and compliance qualification

Vendor product literature may describe security features, but an HMI should not be called “IEC 62443 certified” without a product-specific certificate, scope, edition, and deployment context. IEC 62443 is a family of standards covering industrial automation and control-system security; compliance is not inherited merely by selecting a vendor HMI.

For any option, document:

- identity provider and role mapping;
- command authorization and least privilege;
- TLS/certificate handling;
- network zones and conduits;
- audit events and retention;
- software update and vulnerability response;
- offline behavior and recovery;
- separation of safety functions from ordinary HMI commands.

## Recommended Adeeb integration contract

A vendor-neutral contract makes it possible to use `svui`, a plant HMI, or both. At minimum, expose:

### Read-only state

```text
controller.identity
controller.version
controller.mode                 # live | simulation | fault
controller.connection
robot.model
robot.position.world
robot.position.axis
robot.servo
robot.alarm.active
robot.alarm.code
ethercat.state
ethercat.slaves.summary
command.last
```

Every telemetry item should include a timestamp or sequence number, source, quality/staleness indicator, and units where relevant.

### Commands

Use explicit command resources rather than ambiguous toggles:

```text
POST /commands/move
POST /commands/jog
POST /commands/servo
POST /commands/stop
POST /commands/ethercat/coe-read
POST /commands/ethercat/coe-write
GET  /commands/{command_id}
```

The command response should identify:

- `command_id`;
- accepted, running, completed, cancelled, or failed state;
- structured error code and human-readable detail;
- requested and effective values;
- authorization/audit context where applicable.

`svui`'s existing POST-and-poll behavior is compatible with this model. A future adapter can add WebSocket or Server-Sent Events for notification, but notification transport should not change command ownership or safety semantics.

### Script execution

Treat scripts as jobs with a manifest and policy, not as arbitrary access to the controller:

```text
script id, author, digest, requested capabilities,
maximum duration, maximum motion envelope,
controller-side validation, result, audit record
```

A browser Worker can be the editing and execution environment for simulation or approved development tasks. Production scripts should normally be submitted to a controller-side or gateway-side job service that can authenticate, validate, cancel, and audit them independently of the browser window.

## Decision guide

| Requirement | Preferred starting point |
| --- | --- |
| Adeeb robot commissioning and low-level diagnostics | `svui` |
| Local operator panel with a robot-specific 3D view | `svui` packaged with Tauri |
| Plant-wide dashboard across heterogeneous equipment | Existing plant HMI/SCADA or WebIQ-like platform |
| Cell already standardized on TwinCAT | TwinCAT HMI plus an Adeeb adapter; retain `svui` for service |
| Cell already standardized on CODESYS | CODESYS WebVisu plus a validated Adeeb variable/command mapping |
| ctrlX-based modular automation | ctrlX HMI/Data Layer integration plus Adeeb app/gateway |
| Multi-vendor orchestration | voraus or another orchestration layer, with an explicit Adeeb motion boundary |
| Fleet-level robot abstraction | NOVA integration, with Adeeb behind a supported gateway if required |
| Browser experimentation and simulation | `svui` Pyodide Worker, with no safety-critical authority |
| Safety-rated stop and motion permission | Dedicated safety system, independent of HMI choice |

## Validation plan for an integrator

Before selecting a replacement or combination, run a small proof of concept that demonstrates:

1. connect/disconnect and stale-data handling;
2. live versus simulation indication;
3. one bounded jog and one absolute move;
4. completion, timeout, cancellation, and duplicate-request behavior;
5. alarm propagation and acknowledgement permissions;
6. E-stop and safe-state behavior through the approved safety architecture;
7. configuration versioning and rollback;
8. read-only CoE inspection and a separately authorized write;
9. controller restart and HMI restart recovery;
10. audit records for user, command, target, result, and timestamp;
11. throughput and latency under realistic telemetry load;
12. offline or degraded-network behavior.

Do not use a dashboard demonstration as evidence that a system meets a real-time or safety requirement.

## Sources and verification notes

The following primary or project sources were consulted for this v1.0 comparison. Links are provided so the claims can be rechecked against the selected product release.

- [Adeeb `svui` introduction](../intro.md) — current repository scope, panels, Pyodide Worker, EtherCAT/CoE, and backend boundary.
- [Adeeb system architecture](../architecture/architecture.md) — current frontend layers and service boundaries.
- [Pyodide: using Pyodide in a Web Worker](https://pyodide.org/en/stable/usage/webworker.html) — Worker execution model and separation from the DOM.
- [MDN: Using the WebAssembly JavaScript API](https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Using_the_JavaScript_API) — browser WebAssembly loading, streaming compilation, and memory model.
- [MuJoCo: computation and constraints](https://mujoco.readthedocs.io/en/stable/computation/index.html) — generalized coordinates and equality constraints, including loop-joint modelling.
- [Bosch Rexroth ctrlX AUTOMATION developer documentation](https://developer.ctrlx-automation.com/) — ctrlX APIs and Data Layer documentation entry point. Availability may depend on the selected release and access permissions.
- [Beckhoff TwinCAT HMI](https://www.beckhoff.com/en-us/products/automation/twincat/twincat-hmi/) — product entry point; the exact server, client, and communication features depend on the installed TwinCAT HMI version.
- [CODESYS WebVisu](https://www.codesys.com/products/visualization/webvisu.html) — product entry point for browser visualization of CODESYS applications.
- [WebIQ](https://www.webiq.de/en/) — vendor product entry point; connector and licensing details must be checked for the target edition.
- [voraus robotik](https://www.vorausrobotik.com/) — current product/platform positioning; API and runtime capabilities must be validated against the target release.
- [Wandelbots NOVA documentation](https://docs.wandelbots.com/) — current NOVA OS/cloud documentation entry point, including API, roles, and fleet topics.

### Claims intentionally not made

This document intentionally does not assert that:

- every WASM language/runtime is directly usable in a browser;
- Pyodide can import an arbitrary vendor Python SDK;
- ctrlX Data Layer, ADS, OPC UA, or WebVisu alone provide a safety-rated or deterministic servo loop;
- a vendor HMI is automatically IEC 62443 certified in every deployment;
- all vendor products require a dongle or have the same licensing model;
- a Delta robot can be represented completely by an ordinary serial-chain URDF;
- the current repository's backend is Rust.

Those statements require a specific product version, deployment architecture, and verification evidence.
