# 01. Configuration Workflow, API Contracts & State Synchronization

**Status:** Approved for Implementation  
**Release Target:** v0.3.0-alpha (October 15, 2026)  
**Modules Affected:** `src/lib/api/config.api.ts`, `src/lib/services/configuration.service.ts`, `src/lib/stores/controller/config.svelte.ts`, `backend_resources/adeeb_robotics_controller_dummy/`

---

## 1. Problem Statement & Current State Audit

A deep scan of the current repository reveals severe architectural gaps and UX inconsistencies in the configuration lifecycle:

1. **No Backend File Activation (`load_config`):**  
   The backend exposes `GET /get_config` (which returns the current in-memory `CONFIG`) and `GET /get_config_files` (which lists available YAML files in `config_files/`). However, **there is no endpoint to instruct the backend to load and activate a selected file from disk**. When a user selects a file in `Settings.svelte`, the frontend displays a static confirmation dialog saying *"This config will be loaded next time automatically as default,"* but **zero network requests or store state mutations occur**.

2. **Ambiguity Around "Reset":**  
   The term "Reset" is overloaded across the codebase, causing developer and operator confusion:
   - In `config.svelte.ts`, `resetConfig()` simply reverts the client-side `$state` to the last loaded snapshot (`_originalConfiguration`).
   - In `main.rs`, `POST /reset` performs a full controller software reset (`arc.lock().unwrap().reset()`), terminating EtherCAT cyclic threads and resetting hardware slave states.
   - There is no mechanism to reload the active configuration from disk if external changes occurred, nor to restore factory defaults.

3. **Incomplete Transactional Safety on Save:**  
   In `config.svelte.ts` (`writeToServer`), `_originalConfiguration` is overwritten immediately after network dispatch. If downstream store notifications fail or the backend encounters a disk write error, the store enters an out-of-sync state where `hasChanges()` falsely reports `false`.

4. **Unit Conversion Boundary:**  
   Customer-facing configuration is in **degrees** ($^\circ$) and **millimeters** ($\text{mm}$), while internal controller representations are in **radians** ($\text{rad}$) and internal gear ticks. While the backend implements `convert_config(..., UnitConvert::ToUser / FromUser)`, the frontend does not explicitly document or validate unit integrity upon save.

---

## 2. API Contract Specification

To create a closed, deterministic configuration workflow, the backend API contract must be expanded with explicit endpoints and uniform response structures.

```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / UI
    participant Settings as Settings.svelte
    participant Store as config.svelte.ts
    participant Service as configuration.service.ts
    participant API as ConfigApi (Axios)
    participant Backend as ARC Controller (Rocket)
    participant Disk as Filesystem (config_files/)

    Note over User, Disk: 1. Loading an Existing Config File
    User->>Settings: Select "kuka_config.yml" from dropdown
    Settings->>Store: controller.loadConfigFile("kuka_config.yml")
    Store->>Service: loadConfigFile("kuka_config.yml")
    Service->>API: POST /load_config { file_name: "kuka_config.yml" }
    API->>Backend: HTTP POST /load_config
    Backend->>Disk: Read "config_files/kuka_config.yml"
    Backend->>Backend: Parse YAML, validate schema, unit convert
    Backend-->>API: 200 OK { success: true, data: Config }
    API-->>Service: ApiResponse<Controller>
    Service-->>Store: Controller configuration
    Store->>Store: injectUIUids(config)
    Store->>Store: Update _configuration & _originalConfiguration
    Store-->>Settings: Reactivity triggers UI re-render
    Settings-->>User: Toast: "Configuration kuka_config.yml loaded"
```

### 2.1. Endpoints Specification

#### `GET /get_config_files`
- **Description:** Returns a list of all `.yml` and `.yaml` configuration files present in `config_files/`.
- **Response:**
  ```json
  [
    "app_config.yml",
    "delta_config.yml",
    "kuka_config.yml",
    "default_config.yml"
  ]
  ```

#### `GET /get_config`
- **Description:** Returns the active configuration currently resident in controller memory, converted into user units ($^\circ$, $\text{mm}$).
- **Response:** Complete `Config` JSON payload.

#### `POST /load_config` (NEW - REQUIRED FOR ALPHA)
- **Description:** Loads a specific configuration file from `config_files/`, validates it, activates it in controller memory, and returns the converted configuration.
- **Request Body:**
  ```json
  {
    "file_name": "kuka_config.yml"
  }
  ```
- **Backend Behavior:**
  1. Validates that `config_files/{file_name}` exists.
  2. Deserializes YAML into `Config`.
  3. Verifies EtherCAT cycle time ($N \times 250\,\mu\text{s}$) and kinematic constraints.
  4. Converts from user units ($^\circ$) to internal units ($\text{rad}$).
  5. Updates global `CONFIG.write()`.
  6. Returns 200 OK with the loaded configuration in user units.
- **Error Response (400 / 404):**
  ```json
  {
    "done": false,
    "rslt": 4098,
    "error": "Configuration file 'kuka_config.yml' not found or invalid format"
  }
  ```

#### `POST /save_config` (UPDATED)
- **Description:** Persists the provided configuration to disk. If `file_name` is empty string `""`, overwrites the currently active configuration file.
- **Request Body:**
  ```json
  {
    "config": { /* Complete Controller Object in user units */ },
    "file_name": "my_production_setup.yml"
  }
  ```
- **Backend Behavior:**
  1. Writes to a temporary file (`config_files/{file_name}.tmp`).
  2. Atomically renames temporary file to target file (`fs::rename`).
  3. If saving as the active file, updates in-memory `CONFIG`.
  4. Returns:
     ```json
     {
       "done": true,
       "rslt": 0,
       "file_name": "my_production_setup.yml"
     }
     ```

---

## 3. Disambiguating "Reset": The Three-Tier Architecture

To eliminate ambiguity, the application will explicitly define three distinct Reset actions in both the API and UI:

```
+-------------------------------------------------------------------------+
|                              RESET ACTIONS                              |
+-------------------------------------------------------------------------+
|                                                                         |
|  Tier 1: Discard In-Memory Edits (Revert to Snapshot)                   |
|  Scope: Client-side UI only                                             |
|  Action: _configuration = deepClone(_originalConfiguration)             |
|  Network: Zero HTTP calls                                               |
|  User Context: "I messed up editing Axis 2, revert back to loaded file" |
|                                                                         |
|  Tier 2: Reload Active Config from Disk                                 |
|  Scope: Client + Backend Sync                                           |
|  Action: POST /load_config { file_name: activeFileName }                |
|  Network: 1 HTTP call to backend                                        |
|  User Context: "Reload the file from disk, discarding any unsaved work"|
|                                                                         |
|  Tier 3: Restore Factory Default Configuration                         |
|  Scope: Full Reset to Certified Baseline                                |
|  Action: POST /load_config { file_name: "default_config.yml" }          |
|  User Context: "Wipe all custom parameters, return to shipped defaults"|
|                                                                         |
|  ---------------------------------------------------------------------  |
|  SEPARATE SYSTEM ACTION: Controller Hardware Reset                      |
|  Endpoint: POST /reset                                                  |
|  Scope: Hardware / EtherCAT / Realtime Threads (NOT a config operation) |
+-------------------------------------------------------------------------+
```

### Decision Matrix

| Operation | Store Method | API Call | Triggers Hardware Reset? | Confirmation Dialog Required? |
| :--- | :--- | :--- | :---: | :---: |
| **Discard Edits** | `controller.revertEdits()` | None | No | No (if small) / Yes (if dirty) |
| **Reload from Disk** | `controller.reloadFromDisk()` | `POST /load_config` | No | Yes ("Discard unsaved edits?") |
| **Restore Defaults** | `controller.restoreDefaults()` | `POST /load_config` (`default.yml`) | No | Yes (Destructive warning) |
| **Controller Reset** | `server.resetController()` | `POST /reset` | **Yes** | Yes (E-Stop warning) |

---

## 4. Frontend State Machine & Transactional Safety

### 4.1. Entity Identity & `_uid` Architecture
The backend serialization format relies on array indices (`axes[0]`, `groups[0]`). However, client-side Svelte 5 components require stable references to avoid DOM key recreation and state loss during list manipulation.
- When loading configuration: `injectUIUids(config)` assigns an ephemeral 8-character `_uid` to every array item (`axes`, `groups`, `conveyors`, etc.).
- When sending to backend: `stripUIUids(config)` produces a clean deep clone without any `_uid` properties.
- In v0.3.0-alpha, this round-trip is strictly enforced in `configuration.service.ts` and covered by `stores.test.ts`.

### 4.2. Transactional Write with Automatic Rollback
To prevent store corruption when a network error occurs during `writeToServer`:

```typescript
async function writeToServer(fileName: string = ''): Promise<void> {
  if (!_configuration) throw new Error('No configuration loaded');

  // 1. Snapshot current state before network attempt
  const previousOriginal = deepClone(_originalConfiguration);
  const targetFile = fileName || _currentConfigFile || 'app_config.yml';

  try {
    const configToSave = stripUIUids(_configuration);
    await writeConfiguration(configToSave, targetFile);

    // 2. Commit success
    _currentConfigFile = targetFile;
    _originalConfiguration = deepClone(_configuration);
    _configurationError = null;
    _configurationErrorDetails = null;
    toast.success(`Configuration saved to ${targetFile}`);
  } catch (error) {
    // 3. Rollback on failure
    _originalConfiguration = previousOriginal;
    const msg = error instanceof Error ? error.message : String(error);
    _configurationError = msg;
    toast.error(`Save failed: ${msg}. Edits preserved in memory.`);
    throw error;
  }
}
```

---

## 5. Implementation Tasks for v0.3.0-alpha

1. **Backend (`adeeb_robotics_controller_dummy`):**
   - Implement `#[post("/load_config", format = "json", data = "<request>")]` in `main.rs`.
   - Update `write_config_file` to perform atomic temporary-file writes.
   - Include `default_config.yml`, `delta_config.yml`, and `kuka_config.yml` in `config_files/`.

2. **API & Service Layer (`svui`):**
   - Add `loadConfig(fileName: string)` to `ConfigApi` (`src/lib/api/config.api.ts`).
   - Add `loadConfigFile(fileName: string)` to `configuration.service.ts`.
   - Update `ServerApi` facade to forward `loadConfig`.

3. **Store Layer (`config.svelte.ts`):**
   - Implement `loadConfigFile(fileName: string)`.
   - Implement `revertEdits()` and `reloadFromDisk()`.
   - Add rollback handling in `writeToServer()`.
   - Track `currentConfigFile` reactively.
