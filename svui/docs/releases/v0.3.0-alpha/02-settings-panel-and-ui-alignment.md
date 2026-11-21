# 02. Settings Panel & UI Alignment

**Status:** Approved for Implementation  
**Release Target:** v0.3.0-alpha (October 15, 2026)  
**Modules Affected:** `src/lib/components/panels/settings/settings.svelte`, `src/lib/components/config_dialogs/shared/ConfigManager.svelte`, `src/lib/components/panels/jog/jog.svelte`, `src/lib/components/panels/viz3d/viz3d.svelte`

---

## 1. Audit of Current UX Disconnects in Settings

Our deep scan of `Settings.svelte` (lines 1–419) and associated configuration dialogs revealed critical UX defects:

1. **The "Phantom Load" Dialog:**  
   In `Settings.svelte`:
   ```svelte
   function handleConfigFileSelect(value: string | undefined) {
     if (value && value !== "") {
       selectedConfigFile = value;
       defaultConfigConfirmOpen = true; // Opens modal
     }
   }
   ```
   When the user clicks "OK" in the confirmation dialog, the dialog simply sets `defaultConfigConfirmOpen = false`. It **never triggers a load**, never calls `controllerStore.loadConfigFile()`, and leaves the active configuration completely untouched.

2. **Missing Initialization of File Discovery:**  
   The `loadConfigFiles()` method in `Settings.svelte` is only executed inside `saveAsConfig()` after a new file has already been saved. If an operator opens the Settings panel, the dropdown is empty (`"No config files available"`) unless a Save As action occurred in that same session.

3. **No Active File Banner:**  
   The UI does not display which configuration file is currently running. Operators cannot verify whether they are editing `delta_config.yml`, `kuka_config.yml`, or the factory fallback.

4. **Incomplete 3D Viewport & Jog Synchronization:**  
   While `+page.svelte` wraps `<Jog />` in `{#key config.configuration()}`, `Viz3D` is not dynamically keyed to robot model switches. Switching from a Delta to a KUKA 7-axis configuration does not reliably trigger full 3D asset unloading and reloading without a hard page refresh.

---

## 2. Target UX Architecture for Settings Panel

```
+-------------------------------------------------------------------------------+
|  SETTINGS & CONFIGURATION                                                     |
+-------------------------------------------------------------------------------+
|                                                                               |
|  Active Configuration: [ kuka_config.yml ] [ MODIFIED * ]                     |
|                                                                               |
|  +-------------------------------------------------------------------------+  |
|  | Config File Operations                                                  |  |
|  |                                                                         |  |
|  | Load Profile: [ Select File: kuka_config.yml                    | v ]   |  |
|  |                                                                         |  |
|  | [ Save to Active ]   [ Save As New... ]   [ Revert Edits ]   [ Reload ]  |  |
|  +-------------------------------------------------------------------------+  |
|                                                                               |
|  Subsystem Configurations:                                                    |
|  +-------------------------------------------------------------------------+  |
|  | [ 🌐 Ethernet ]  [ ⚡ EtherCAT ]  [ ⚙️ Axes (7) ]     [ 🤖 Groups (1) ]   |  |
|  | [ 📷 Cameras ]   [ 📦 Containers] [ 🏭 Conveyors ]   [ 🔄 Cycles ]       |  |
|  +-------------------------------------------------------------------------+  |
|                                                                               |
+-------------------------------------------------------------------------------+
```

### 2.1. File Lifecycle Workflows

#### A. File Selection & Loading Flow
1. **Trigger:** User chooses a file from the "Load Profile" dropdown.
2. **Dirty Check:** If `hasChanges()` is `true`, a prompt appears:  
   *"You have unsaved changes in the current configuration. Discard them and load '{selectedFile}'?"*
3. **Execution:** On confirm, call `controllerStore.loadConfigFile(selectedFile)`.
4. **Post-Load Sync:**
   - Update `currentConfigFile` state in `config.svelte.ts`.
   - Re-derive axes count, robot model type (`Adeeb-D1000Z` vs `KUKA-LBR-iiwa-14-R820`), and world coordinate type (`XYZ`, `XYZRz`, `XYZRxyz`).
   - Emit model switch signal to `roboVizStore` to load appropriate GLTF/Draco 3D assets.
   - Display success toast: `"Loaded configuration profile: {selectedFile}"`.

#### B. Save to Active File Flow
1. **Pre-condition:** `hasChanges === true` and controller is connected.
2. **Action:** User clicks **"Save Config"**.
3. **Validation:** Run `validation.validateConfiguration(config)`. If invalid, display modal listing blocking validation errors.
4. **Persistence:** Dispatch `POST /save_config` with `file_name: activeConfigFile`.
5. **UI State:** Unsaved badge clears (`hasChanges = false`), success toast confirmed.

#### C. Save As New Profile Flow
1. **Trigger:** User clicks **"Save As..."**.
2. **Modal Input:** Operator enters new filename (e.g., `high_speed_kuka.yml`). Automatic extension validation (`.yml` / `.yaml`).
3. **Dispatch:** Dispatch `POST /save_config` with new filename.
4. **List Refresh:** Automatically execute `loadConfigFiles()` to update dropdown.
5. **Activation:** Switch active configuration pointer to the new file.

---

## 3. Synchronizing Settings Across UI Panes

When the active configuration updates in Settings, every panel across the application must synchronize without requiring a browser refresh.

### 3.1. 3D Visualization Synchronization (`Viz3D`)
- **Current Issue:** The 3D scene creates meshes based on `roboVizStore.currentModel()`. If the configuration changes the group's `model_name` from `Adeeb-D1000Z` to `KUKA-LBR-iiwa-14-R820`, the 3D renderer must:
  1. Traverse existing scene hierarchy and dispose geometries and materials.
  2. Instantiate the appropriate `RobotModel` implementation (`SerialDHRobotModel` vs `DeltaRobotModel`).
  3. Load the corresponding GLB part files with Draco decompression.
  4. Reset camera frustum and controls to encompass the new robot work envelope.
- **Implementation in v0.3.0-alpha:**
  In `roboViz/model.svelte.ts`, create a reactive effect listening to `controllerStore.configuration()?.groups?.[0]?.model_name`:
  ```typescript
  $effect(() => {
    const configModel = controllerStore.getRobotModelName();
    if (configModel && configModel !== roboVizStore.currentModelId()) {
      roboVizStore.switchRobotModel(configModel);
    }
  });
  ```

### 3.2. Jog Panel Synchronization (`Jog.svelte`)
- **Dynamic Axes Expansion:** In `jog.svelte`, axes must not be hardcoded to 4 or 5. For KUKA 7-axis, `jointPosition` must reactively bind to 7 axes sliders and limits.
- **World Type Resolution:** The active group's `world_type` dictates the Cartesian controls:
  - `XYZ` $\rightarrow$ X, Y, Z translations.
  - `XYZRz` $\rightarrow$ X, Y, Z + Rz tool yaw (Delta).
  - `XYZRxyz` $\rightarrow$ Full 6-DOF Cartesian pose (KUKA 7-axis).
- **Limit Binding:** Jog sliders must clamp dynamically to `axis.min_pos` and `axis.max_pos` defined in the loaded configuration.

---

## 4. Entity Drawers Refactoring (`ConfigManager.svelte`)

`ConfigManager.svelte` acts as the universal host for drawer configuration modals. The following fixes must be completed for alpha:

1. **Save/Add Flow Fix:**
   - In `ConfigManager.svelte`, ensure newly added axes, cameras, and parts trigger instant reactivity in the parent store without losing `_uid`.
   - Prevent deletion of non-terminal array items (as required by the backend indexing model).

2. **Validation Feedback in Drawers:**
   - When editing an axis in `AxesConfig.svelte`, if `min_pos >= max_pos`, render inline red error banner and disable the "Done" button.
   - When editing `EthercatConfig.svelte`, validate that `cycle_time` is a multiple of $250\,\mu\text{s}$. If not, surface a warning indicating the controller will round to the nearest multiple.

3. **Dirty State Indication on Subsystem Buttons:**
   - On each subsystem button in Settings (e.g., `Axes (7)`), render a subtle dot or badge if modifications have been made inside that specific drawer.
