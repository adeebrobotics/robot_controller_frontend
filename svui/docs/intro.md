# Introduction to the Adeeb Robot Controller UI

The Adeeb Robot Controller UI (`svui`) is a web-based operator and developer
front-end for Adeeb robotic systems. It packages a Svelte 5 / SvelteKit
single-page application inside Tauri so the same UI runs in a browser or as a
native desktop binary on Windows, macOS, and Linux.

The UI talks to a Python/FastAPI backend (the "server") over HTTP on
`127.0.0.1:55000`. A POST-and-poll protocol means every non-trivial command is
acknowledged immediately and then polled until the server marks it `done`,
which keeps the UI responsive while the controller does the real work.

## What the UI is for

The UI gives a single operator workspace for everything needed to bring up,
configure, drive, observe, and script an Adeeb robot. The supported robot
models today are:

- **Adeeb-D1000Z** — a Delta robot with parallel kinematics (3 axes plus an
  optional Rz rotation).
- **KUKA-LBR-iiwa-14-R820** — a 7-axis serial arm using DH parameters.

It can also run against the server in **simulation mode**, so the whole
interface — including the 3D view and live jogging — is usable without real
hardware attached.

## Main panels

The interface is organised as a resizable layout: a left sidebar with the
control panels, a large right pane that holds the 3D visualiser on top of a
system tray. All sidebar panels stay mounted and are toggled with CSS
visibility, so switching between them preserves state.

### Jog control

The jog panel is the manual driving seat. It exposes:

- A live **Position card** showing the current world coordinates (X, Y, Z, Rz)
  and a "Move to" action that dispatches an absolute group move.
- **World** and **Axis** jog tabs with per-axis ± buttons.
- Three preset **step sizes** (small / medium / large) plus the ability to
  enqueue moves.
- **Servo toggles** for individual axes and for the world group, with
  optimistic UI updates reconciled against the server's reported servo
  state.
- Automatic start of position tracking whenever the panel becomes active,
  so positions stay live without manual refreshes.

### 3D visualisation

The Viz3D pane renders the robot model in a Three.js scene with OrbitControls.
It uses a stateless `RobotModel` interface: the controller status owns the
position, and the model is asked for the new part orientations on every
update. The background colour resolves from the active shadcn theme, so light
and dark modes both look correct.

The pane also carries:

- A **toolbar** (toggleable from the header) for view options.
- An **emergency-stop button** that calls the server's E-stop endpoint.

### Settings and configuration

The Settings panel is the GUI configuration manager. It covers every entity
type the controller understands and exposes them as cards:

- Ethernet
- EtherCAT
- Axes
- Groups (kinematic chains)
- Cameras
- Conveyors
- Containers
- Parts
- Cycles

The panel also owns the **server connection** form (address + port), a
**save / load as** dialog for config files, an unsaved-changes indicator, and
a `ConfigManager` component that wraps the shared editor used elsewhere.

### Scripting

The Scripting panel embeds a Python environment in the browser using Pyodide
running inside a Web Worker (`/pyodide-worker.mjs`). Code is streamed to the
worker, stdout/stderr stream back live, and execution is cancelled by
terminating the worker entirely. This lets operators write and run scripts
without leaving the UI.

### Server State

The Server State panel is a developer tool that lists every server endpoint
in an accordion, lets you invoke any endpoint directly, and shows the request
log with durations, statuses, and payloads. It's the same surface the rest
of the UI uses, but exposed for debugging and ad-hoc inspection.

### EtherCAT

The EtherCAT panel lists slaves on the bus and reads their CoE (CAN over
EtherCAT) object dictionaries. Object rows are loaded lazily, expandable to
children, and values can be read or written through a dialog. A per-slave
cache keeps metadata and value versions coherent as you navigate.

### System tray

A docked bottom tray exposes:

- A **Console** tab that accepts free-form command input with a running
  history (placeholder for a future command-execution service).
- A **Log** tab for centralised application logs, classified and rendered
  with the logging architecture's level and category conventions.

## Cross-cutting features

A few features don't belong to a single panel but are visible everywhere.

### Header

The sticky top header holds the Adeeb logo, the active theme indicator with a
manual light/dark toggle, the alarm status indicator, the 3D toolbar toggle,
and the prominent **Emergency Stop** button. The E-stop is always reachable
regardless of which panel is open.

### Status bar

A fixed bottom status bar reports the live state of the system: software
version (with a development-mode badge when applicable), robot model,
connection badge (connected / disconnected / error), an in-flight API
indicator, and a rolling average response time computed from the last ten
logged API calls.

### Splash screen

On launch, a splash screen guides the operator through the bring-up steps:
connect to the server, load a configuration file, initialise the network,
initialise the axes, and run a combined "init all" with progress feedback.
It blocks the main UI until each step succeeds and reports errors inline.

### Connection lifecycle

The connection store is the single source of truth for whether the server is
reachable. A **60-second master timeout** in the API store acts as a circuit
breaker: if API requests remain pending for that window, the UI aborts active
requests and disables server communication until the operator resets state.
This is the authoritative upper bound on continuous pending work, even though
`requestOp` has a longer configured per-command polling budget of 20 × 5 seconds.
Position tracking and panel-level polling only run while the connection is
healthy.

### Theming and layout

The UI is built with Tailwind CSS 4 and the shadcn/ui Svelte port, plus
bits-ui and Lucide icons. The application respects the system colour scheme
and lets the operator override it manually. The layout itself is resizable
through `paneforge`, with a collapsible left sidebar and a split right pane
between the 3D visualiser and the system tray.

## Putting it together

A typical operator workflow looks like:

1. Launch the app — the splash screen connects to the backend and loads the
   saved configuration.
2. Use **Settings** to verify axes, groups, and I/O; load a different
   configuration file if needed.
3. Open the **3D view** to see the robot, then move to the **Jog** panel to
   drive axes manually or move to a target world position.
4. Use **Scripting** for repeatable tasks, or **EtherCAT** to inspect and
   tweak low-level slave parameters.
5. Watch **System tray** logs and the **status bar** for connection,
   response time, and alarm state. Hit the header E-stop at any time if
   something goes wrong.

For deeper material, see the [Architecture](./architecture/architecture.md)
overview and the [Reference](./reference/) section.
