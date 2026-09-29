# 04. Multi-Kinematics Execution: KUKA 7-Axis & Delta Robot Models

**Status:** Approved for Implementation  
**Release Target:** v0.3.0-alpha (October 15, 2026)  
**Modules Affected:** `src/lib/robo_models/`, `src/lib/components/panels/jog/`, `src/lib/config/`, `backend_resources/adeeb_robotics_controller_dummy/`

---

## 1. Executive Kinematics Overview

A core milestone requirement for `v0.3.0-alpha` is guaranteeing complete, bug-free operational support for both supported robot architectures:
1. **Adeeb-D1000Z:** A high-speed 4-DOF parallel Delta robot (3 parallel arm revolute joints + 1 central rotary $R_z$ joint).
2. **KUKA LBR iiwa 14 R820:** A 7-DOF redundant serial articulated robot arm governed by Denavit-Hartenberg (DH) parameters.

```
+-----------------------------------------------------------------------------------------+
|                                KINEMATIC DUALITY IN SVUI                                |
+-----------------------------------------------------------------------------------------+
|                                                                                         |
|       Adeeb-D1000Z (Delta)                     KUKA LBR iiwa 14 R820 (Serial DH)        |
|  +-----------------------------+             +---------------------------------------+  |
|  | Topology: Parallel (3+1)    |             | Topology: Serial Articulated (7-DOF)  |  |
|  | World Type: XYZRz           |             | World Type: XYZRxyz                   |  |
|  | Coordinates: [X, Y, Z, Rz]  |             | Coordinates: [X, Y, Z, Rx, Ry, Rz]    |  |
|  | Joint Axes: 4 (0, 1, 2, 3)  |             | Joint Axes: 7 (0, 1, 2, 3, 4, 5, 6)   |  |
|  | Limits: Cylindrical Z       |             | Limits: Per-Joint Angular Limits      |  |
|  | 3D Model: DeltaRobotModel   |             | 3D Model: SerialDHRobotModel          |  |
|  +-----------------------------+             +---------------------------------------+  |
+-----------------------------------------------------------------------------------------+
```

---

## 2. Root Cause Analysis: The KUKA 7-Axis Configuration Bug

During our deep scan of `default_config.json`, a critical blocker was discovered in the KUKA group definition:

```json
// CURRENT BROKEN CONFIGURATION IN default_config.json:
{
  "model_name": "KUKA-LBR-iiwa-14-R820",
  "world_type": "XYZRxyz",
  "axs_idx_vec": [0, 1, 2, 3, 4, 5], // <-- BUG 1: Only 6 axes specified!
  "group_type": {
    "SerialDH": {
      "theta": [0, 0, 0, 0, 0, 0],       // <-- BUG 2: 6 links instead of 7!
      "a":     [25, 315, 35, 0, 0, 0],
      "d":     [400, 0, 0, 670, 0, 158],
      "alpha": [-90, 0, 90, -90, 90, 0]
    }
  }
}
```

Furthermore, the default `axes` array only contains **5 axes** (`slv_idx: 0..4`), meaning any attempt to activate Group 1 causes:
- Array index out-of-bounds in `getAxes()` and `jogService`.
- Forward kinematics rejection: `SerialDHRobotModel` throws `"Expected 7 joints, got 6"`.
- 3D rendering failure: `SerialDHParts` has assets for `link1` through `link7`, but link 7 is never instantiated.

---

## 3. Canonical Kinematic Specifications

### 3.1. KUKA LBR iiwa 14 R820 (Canonical 7-DOF DH Parameters)

To resolve the defect, a dedicated `kuka_config.yml` and corrected `default_config.json` entry are established:

| Joint | Type | $\theta_i$ ($^\circ$) | $d_i$ ($\text{mm}$) | $a_i$ ($\text{mm}$) | $\alpha_i$ ($^\circ$) | Min Limit ($^\circ$) | Max Limit ($^\circ$) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **A1** | Revolute | $0^\circ$ | $360.0$ | $0.0$ | $-90^\circ$ | $-170^\circ$ | $+170^\circ$ |
| **A2** | Revolute | $0^\circ$ | $0.0$ | $0.0$ | $+90^\circ$ | $-120^\circ$ | $+120^\circ$ |
| **A3** | Revolute | $0^\circ$ | $420.0$ | $0.0$ | $+90^\circ$ | $-170^\circ$ | $+170^\circ$ |
| **A4** | Revolute | $0^\circ$ | $0.0$ | $0.0$ | $-90^\circ$ | $-120^\circ$ | $+120^\circ$ |
| **A5** | Revolute | $0^\circ$ | $400.0$ | $0.0$ | $-90^\circ$ | $-170^\circ$ | $+170^\circ$ |
| **A6** | Revolute | $0^\circ$ | $0.0$ | $0.0$ | $+90^\circ$ | $-120^\circ$ | $+120^\circ$ |
| **A7** | Revolute | $0^\circ$ | $126.0$ | $0.0$ | $0^\circ$ | $-175^\circ$ | $+175^\circ$ |

```yaml
# config_files/kuka_config.yml
groups:
  - axs_idx_vec: [0, 1, 2, 3, 4, 5, 6]
    pos: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
    blending: "quintic"
    model_name: "KUKA-LBR-iiwa-14-R820"
    world_type: !XYZRxyz
    group_type: !SerialDH
      theta: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
      a:     [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
      d:     [360.0, 0.0, 420.0, 0.0, 400.0, 0.0, 126.0]
      alpha: [-90.0, 90.0, 90.0, -90.0, -90.0, 90.0, 0.0]
      joint_type: [!Revolute, !Revolute, !Revolute, !Revolute, !Revolute, !Revolute, !Revolute]
```

### 3.2. Adeeb-D1000Z (Delta 4-DOF Specification)

The Delta configuration remains the primary benchmark for pick-and-place high-speed packaging:
- **Base Radius:** $255.0\,\text{mm}$
- **Upper Arm Length:** $415.0\,\text{mm}$
- **Lower Arm Length:** $808.0\,\text{mm}$
- **Platform Radius:** $76.0\,\text{mm}$
- **Motor Offsets:** $[0^\circ, 120^\circ, 240^\circ]$
- **Cylindrical Workspace Bounds:**
  - $Z_{\min} = 695.0\,\text{mm}$
  - $Z_{\max} = 829.0\,\text{mm}$
  - $R_{xy,\max} = 440.0\,\text{mm}$
- **Home Position:** $[0.0, 0.0, 711.9, 0.0]$

---

## 4. Jog Panel Multi-Kinematics Execution

### 4.1. Joint Coordinate Jogging (`AxisJogTab.svelte`)
- **Dynamic Slider Generation:** Sliders are bound to the actual length of `jointPosition`. For KUKA, 7 independent sliders (A1 through A7) render with correct angular degree readouts and limits.
- **Deduplicated Step Queuing:** In `jog.service.ts`, rapid button presses are deduplicated:
  ```typescript
  public queueAxisMovement(axisName: AxisName | number, value: number): void {
    const key = String(axisName);
    const existingIndex = this.movementQueue.findIndex(m => m.axisName === key);
    if (existingIndex >= 0) {
      this.movementQueue[existingIndex] = { axisName: key, value };
    } else {
      this.movementQueue.push({ axisName: key, value });
    }
    if (!this.isProcessingQueue) this.processMovementQueue();
  }
  ```
- **Limit Protection:** The jog service clamps target positions against `axis.min_pos` and `axis.max_pos` before sending network requests, preventing avoidable `0x100B` alarms.

### 4.2. Cartesian World Jogging (`WorldJogTab.svelte`)
- When `world_type === 'XYZRz'` (Delta):
  - Displays X, Y, Z translational step buttons plus Rz rotation buttons.
  - Position display shows $[X, Y, Z, R_z]$.
- When `world_type === 'XYZRxyz'` (KUKA):
  - Displays X, Y, Z translations plus full 3D rotation controls: Rx (Roll), Ry (Pitch), Rz (Yaw).
  - Target commands utilize 6-DOF pose arrays: $[x, y, z, R_x, R_y, R_z]$.

---

## 5. 3D Viewport Rendering & Asset Pipeline

### 5.1. Three.js Model Traversal
Both models use Draco-compressed GLB files loaded via `asset_loader.ts`:
- **SerialDH:** `KUKA-LBR-iiwa-14-R820/link_0.glb` (base) through `link_7.glb`.
  - Global inversion: The KUKA model coordinate frame is inverted relative to Three.js global Y-up:
    ```typescript
    this.rootGroup.rotation.x = Math.PI;
    this.rootGroup.updateMatrixWorld(true);
    ```
- **Delta:** `Adeeb-D1000Z/upper_plate.glb`, `upper_arm.glb`, `lower_rod.glb`, `lower_plate.glb`, `upper_rz.glb`, `lower_rz.glb`.
  - Real-time kinematic linkage transformation recalculates lower rod rotations via inverse vector geometry.

---

## 6. Implementation & Verification Checklist for Alpha

1. **Config Correction:**
   - Update `default_config.json` with valid 7-joint KUKA DH parameters and 7 corresponding axis definitions.
   - Create `backend_resources/adeeb_robotics_controller_dummy/kuka_config.yml`.

2. **Jog Service Stabilization:**
   - Verify `parseAxisIndex` correctly handles `axis5` and `axis6` without falling back to -1.
   - Ensure `MotionService.axisMoveToPosition` passes precision and respects configured speed percent.

3. **3D Viewport Switching:**
   - Verify that loading `delta_config.yml` loads Delta 3D meshes without error.
   - Verify that loading `kuka_config.yml` disposes Delta meshes and loads all 7 KUKA links.
