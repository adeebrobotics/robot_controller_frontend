# SVUI Jogging Architecture & Specifications (v1.0)

**Date:** September 2026  
**Location:** `/data/web/Omar/robot_controller_frontend/svui/docs/v1.0/`  
**Purpose:** Technical specifications for the Jog Panel, dynamic configuration binding, conveyor jogging, and motion execution.

---

## 1. Overview & Core Philosophy

The **Jog Panel** is the primary manual control interface for machine operators. It allows:
1. **Cartesian Base-Frame Jogging:** Moving the robot's Tool Center Point (TCP) in the configured base/world coordinate frame ($X, Y, Z, R_z).
2. **Joint Axis Jogging:** Moving individual robot joints ($A_0, A_1, A_2, \dots, A_n$) within configured soft limits.
3. **Conveyor Jogging:** Driving conveyor belts forward/reverse and setting manual jog speeds.

### Critical Boundary Rule
> [!IMPORTANT]
> **Zero Container Coupling:**  
> Containers (trays, pallets, boxes) are **passive mechanical fixtures**. They possess no actuators, drives, or encoder feedback. The Jog Panel and `JogService` must **never depend on or import `ContainerService`**.

---

## 2. Configuration Binding and Explicit Refresh

### Two separate concerns
The Jog Panel has two different responsibilities that should not be conflated:

1. **Render the current frontend snapshot.** The panel derives its jog view-model from `configStore`, telemetry, and device state. This should remain reactive and inexpensive.
2. **Synchronize with the controller.** The panel does not need to watch or poll the backend configuration. A configuration refresh is requested by the owner of the lifecycle when the controller configuration is known to have changed.

The controller remains authoritative for every motion request. A stale HMI snapshot must never be treated as a safety check; the controller revalidates axes, limits, modes, and permissions.

### The Current Problem in SVUI
In the current implementation:
* [`AxisJogTab.svelte`](file:///data/web/Omar/robot_controller_frontend/svui/src/lib/components/panels/jog/components/AxisJogTab.svelte#L27) executes:
  ```ts
  // Static one-time read on component initialization
  const axisConfig = getAxisConfig();
  ```
* This becomes stale after a **known frontend configuration reload**:
  - loading a configuration with 6 axes instead of 4 does not rebuild the sliders;
  - changed soft limits (`min_pos`, `max_pos`) or axis names are not reflected;
  - newly configured conveyor drives are not represented in the jog UI.

The fix is not a backend watcher inside the Jog Panel. The fix is to reload the authoritative configuration at explicit lifecycle points and derive the panel from the refreshed store.

### Configuration refresh triggers
`configService.reloadAuthoritativeConfig()` should be called after:

- initial controller connection;
- loading or activating a configuration;
- successful backend configuration save;
- controller reconnect or controller restart;
- an explicit user refresh;
- a future `config.changed` event or changed `configRevision` reported by the controller.

A successful refresh replaces the store snapshot once. All consumers then update through normal Svelte reactivity.

### Live position and drive-state telemetry

The Jog Panel must display live controller feedback, not only configuration:

- TCP/tool pose in the configured base frame;
- joint/axis positions for the selected kinematic group;
- drive/servo enable state;
- active alarms and motion state;
- telemetry freshness, disconnected, or stale state.

The current lifecycle is:

```text
ui.activePanel() === 'jog'
  -> ensure startPositionTracking() is running
  -> getStatusInst() polling in system/runtime
  -> controllerStatus.updateStatus(data)
  -> Jog Panel derives worldPosition, jointPosition, and servo state
```

This position tracker is intentionally separate from configuration synchronization. It is expected to run while the Jog Panel is active because the operator needs feedback after every jog request. If the splash screen, 3D visualizer, toolbar, or another consumer already owns tracking, the Jog Panel must reuse the existing tracker rather than start a second interval. Do not unconditionally stop tracking on panel unmount: the sidebar keeps panels mounted and another consumer may still require telemetry.

After a jog command, the panel should wait for controller telemetry to update the displayed position. It may show a command as accepted or running, but it must not claim that the physical position changed based only on the button response.

### World-jog drawing model

The world-jog canvas must not derive its drawing from the physical `config.axes` array. It consumes a normalized list of Cartesian degrees of freedom from the selected kinematic group's `world_type`:

| `world_type` | Draw and offer |
| --- | --- |
| `XYZ` | `X`, `Y`, `Z` linear controls in `mm` |
| `XYZRz` | `X`, `Y`, `Z` in `mm`; `Rz` in `deg` |
| `XYZRxyz` | `X`, `Y`, `Z` in `mm`; `Rx`, `Ry`, `Rz` in `deg` |

For legacy configurations without the future axis metadata fields, normalize defaults as follows:

- `linear: true` means a linear physical axis in `mm`;
- missing `linear` means a rotary physical axis in `deg`;
- an axis in `groups[].axs_idx_vec` is a robot kinematic joint;
- an axis outside that mapping is an auxiliary axis, such as the current conveyor drive;
- missing or unknown `world_type` falls back to `XYZRz` with a visible configuration warning.

This is deliberately separate from physical-axis drawing. Physical axes answer “which drive/joint can be jogged?” World DOFs answer “which Cartesian command dimension can be rendered and sent?” `Rx`, `Ry`, and `Rz` are rotational DOFs and must use angular step sizes and labels even when the underlying robot joints are different types.

The current Delta default is therefore `XYZRz`, with a fixed `X/Y/Z` linear layout and one `Rz` rotary control. `Rx` and `Ry` should not appear until `world_type` explicitly advertises them or a future controller capability descriptor confirms them.

### The v1.0 Dynamic Architecture
In v1.0, the Jog Panel derives all controls from the current store snapshot. It does not own configuration polling or an independent backend subscription:

```mermaid
flowchart TD
    ConfigStore["configStore\n(axes[], conveyors[])"]
    StatusStore["telemetryStore\n(current positions)"]
    DeviceStore["deviceStore\n(servo power, alarms)"]

    JogModel["JogViewModel (Derived State)\n$derived.by(() => {...})"]
    ConfigStore --> JogModel
    StatusStore --> JogModel
    DeviceStore --> JogModel

    JogModel --> WorldTab["WorldJogTab (XYZ / Rz)"]
    JogModel --> AxisTab["AxisJogTab (Dynamic Sliders)"]
    JogModel --> ConvTab["ConveyorJogTab (Belt Controls)"]
```

### Joggable Item Specification (`JogItem`)
Every joggable entity is mapped to a normalized descriptor:

```ts
export interface JogItem {
  id: string;               // e.g. 'axis-0', 'conveyor-0'
  index: number;            // Index in backend array
  label: string;            // e.g. 'Axis 0 (Base)', 'Conveyor 1 (Infeed)'
  category: 'robot_joint' | 'conveyor';
  isLinear: boolean;        // true = mm, false = degrees
  unit: 'mm' | '°';
  color: string;            // Theme accent color
  limits: {
    min: number;
    max: number;
  };
  currentPosition: number;  // Live telemetry reading
  servoEnabled: boolean;    // Live drive power state
}
```

---

## 3. Dynamic UI Generation in Svelte 5

### Deriving Joggable Axes & Conveyors
In `jog.svelte` or a dedicated view-model rune:

```svelte
<script lang="ts">
  import { configStore } from '$lib/stores/config.svelte';
  import { telemetryStore } from '$lib/stores/telemetry.svelte';
  import { deviceStore } from '$lib/stores/device.svelte';

  // Rebuild the local view model whenever the store snapshot changes.
  // This is reactive rendering, not a backend configuration watcher.
  const jogAxes = $derived.by<JogItem[]>(() => {
    const rawAxes = configStore.axes() ?? [];
    const positions = telemetryStore.jointPositions() ?? [];
    const servos = deviceStore.axesServoStatus() ?? [];

    return rawAxes.map((axis, i) => ({
      id: `axis-${i}`,
      index: i,
      label: axis.name || `Axis ${i}`,
      category: 'robot_joint',
      isLinear: axis.linear ?? false,
      unit: axis.linear ? 'mm' : '°',
      color: AXIS_COLORS[i % AXIS_COLORS.length],
      limits: {
        min: axis.min_pos ?? (axis.linear ? -1000 : -180),
        max: axis.max_pos ?? (axis.linear ? 1000 : 180)
      },
      currentPosition: positions[i] ?? 0,
      servoEnabled: servos[i] ?? false
    }));
  });

  const jogConveyors = $derived.by<JogItem[]>(() => {
    const rawConveyors = configStore.conveyors() ?? [];
    return rawConveyors.map((conv, i) => ({
      id: `conveyor-${i}`, // view-model key; not a durable controller entity ID
      index: i,
      label: `Conveyor ${i}`,
      category: 'conveyor',
      isLinear: true,
      unit: 'mm',
      color: 'amber',
      limits: { min: 0, max: conv.length ?? 2000 },
      currentPosition: 0, // Auxiliary belt position/speed
      servoEnabled: true
    }));
  });
</script>
```

### Rendering Dynamic Sliders in `AxisJogTab.svelte`
Instead of a hardcoded loop, `AxisJogTab` iterates over `jogAxes`:

```svelte
<div class="space-y-3">
  {#each jogAxes as axis (axis.id)}
    <AxisSlider
      label={axis.label}
      color={axis.color}
      unit={axis.unit}
      isLinear={axis.isLinear}
      stepSize={getStepSize(currentStepOption, axis.isLinear)}
      currentValue={axis.currentPosition}
      min={axis.limits.min}
      max={axis.limits.max}
      servoEnabled={axis.servoEnabled}
      disabled={isJogging || !axis.servoEnabled}
      onMove={(step) => jogService.jogAxis(axis.index, step)}
      onServoToggle={(state) => deviceService.setAxisServo(axis.index, state)}
    />
  {/each}
</div>
```

---

## 4. Jog Modes & Motion Dispatch

```mermaid
sequenceDiagram
    participant User as Operator
    participant UI as AxisSlider / WorldTab
    participant JS as JogService
    participant Safety as SoftLimitCheck
    participant API as MotionApi
    participant Robot as Backend Controller

    User->>UI: Click "+10mm" on Axis 1
    UI->>JS: jogAxis(index: 1, step: +10)
    JS->>Safety: Check (currentPos + 10 <= maxLimit)
    alt Soft Limit Exceeded
        Safety-->>JS: Reject (Out of bounds)
        JS-->>UI: Toast warning ("Soft limit reached")
    else Safety Passed
        Safety-->>JS: OK
        JS->>API: POST /axis_jog { axs_idx: 1, step: 10 }
        API->>Robot: Dispatch EtherCAT move pulse
        Robot-->>API: { done: true, rslt: 0 }
        API-->>JS: Success
    end
```

### 4.1 Cartesian Base-Frame Jogging
* **Target:** Tool Center Point (TCP) in the configured base coordinate frame.
* **Commands:**
  - $X \pm \Delta$: Moves TCP forward/backward along World X.
  - $Y \pm \Delta$: Moves TCP left/right along World Y.
  - $Z \pm \Delta$: Moves TCP up/down along World Z.
  - $R_z \pm \Delta\theta$: Rotates end-effector around World Z.
* **API Call:** `motionApi.groupJog(groupIdx, cartesianAxisIdx, step)`.

### 4.2 Joint Jogging
* **Target:** Individual physical actuator drives.
* **Commands:** Discrete step pulse ($\pm 0.1, \pm 1, \pm 10$ deg/mm) or direct move-to-target.
* **API Call:** `motionApi.axisJog(axisIdx, step)`.

### 4.3 Conveyor Jogging
* **Target:** Auxiliary conveyor drive.
* **Controls:**
  - **Jog Forward / Reverse:** Runs the belt at a jog speed while button is pressed or step pulses.
  - **Jog Speed Selector:** $10\%, 25\%, 50\%, 100\%$ of nominal conveyor speed.
* **API Call:** `motionApi.convSetSpd(conveyorIdx, speed)` or `motionApi.axisJog(conveyorAxisIdx, step)`.

---

## 5. Safety, Queuing & Error Interlocks

1. **Non-Overlapping Motion Queue:**
   - `JogService` enforces sequential execution.
   - If the operator clicks a jog button while a previous pulse is executing, subsequent requests are dropped or queued with strict max depth (1) to prevent run-away motion.
2. **Soft Limit Clamping:**
   - Before dispatching any jog move, `JogService` checks:
     $$\text{targetPos} = \text{currentPos} + \text{step}$$
     $$\text{min\_pos} \le \text{targetPos} \le \text{max\_pos}$$
   - If outside limits, the move is clamped or rejected with an audible/visual alert.
3. **Servo Interlock:**
   - Jog buttons remain disabled if the corresponding drive servo is powered off (`servo_on === false`).
   - Toggling the servo switch calls `deviceService.setAxisServo(axisIndex, state)` with confirmation.
4. **Emergency Stop (E-Stop):**
   - Immediate high-priority dispatch bypassing all queues: `motionApi.emergencyStop()`.
