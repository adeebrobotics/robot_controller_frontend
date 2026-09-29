
# Configuration Lifecycle

**Status:** Accepted target architecture  
**Parent:** [01-macro-architecture.md](./01-macro-architecture.md)  
**Date:** September 2026

## 1. Purpose

Configuration is controller-authoritative. The controller owns validation, normalization, activation, and revision. The HMI edits local drafts, submits to the controller, and reloads the authoritative revision after commit. Structural changes trigger a coordinated reset of dependent stores and visualization rather than hot-patching live reactive trees.

This document specifies the authority model, configuration flow, drafts and validation, revisioning, entity identity, structural-change classification, the coordinated reset sequence, jog normalization, refresh triggers, and recovery. Service responsibilities are in [06-service-architecture.md](./06-service-architecture.md); store reset semantics in [05-hmi-data-layer.md](./05-hmi-data-layer.md).

## 2. Authority model

The controller is the configuration authority:

- **Validation** — the controller validates schema, limits, dependencies, and hardware compatibility before committing.
- **Normalization** — the controller may normalize values (clamp to limits, resolve dependencies, recalculate derived fields) and reports the effective configuration.
- **Activation** — the controller activates a configuration and returns a revision identifier.
- **Revision** — the controller tracks configuration revisions; commands and telemetry carry `expectedConfigRevision` / `configRevision` so the HMI detects staleness.

The HMI owns local drafts and presentation:

- **Drafts** — dialogs edit isolated local copies; `configStore` is not mutated until authoritative reload.
- **View metadata** — the HMI attaches `uiKey`, `index`, and `entityType` for presentation; these are stripped before submission.
- **Dirty state** — the HMI computes diffs between the saved and working copies for unsaved-changes indicators.

The HTTP/RPC API is the transport. The controller/runtime owns validation, normalization, activation, and revision.

## 3. Configuration flow

```mermaid
sequenceDiagram
    participant UI as Config Dialog / Drawer
    participant CSvc as ConfigService
    participant CStore as configStore
    participant API as ConfigApi
    participant BE as Controller Runtime

    UI->>UI: User edits form (local draft buffer)
    UI->>CSvc: submitEntityUpdate(entityType, index, draftData)
    note over CStore: configStore is not modified yet
    CSvc->>CSvc: validate schema, strip UI metadata
    CSvc->>API: POST /save_cfg (or targeted entity update)
    API->>BE: Commit to controller runtime
    BE-->>API: 200 OK + configRevision + effective config
    CSvc->>API: GET /get_cfg (authoritative reload)
    API-->>CSvc: Authoritative Controller JSON
    CSvc->>CSvc: classifyChange(old, new) → structural or in-place
    alt structural change
        CSvc->>CStore: quiesce + reset dependent stores
        CSvc->>CStore: setAuthoritativeConfig(freshConfig)
        CSvc->>CSvc: reinitialize models, subscriptions, view models
    else in-place change
        CSvc->>CStore: setAuthoritativeConfig(freshConfig)
    end
    CStore-->>UI: Reactive update from server truth
    UI->>UI: Close edit mode / toast success
```

The flow has five stages:

1. **Local draft isolation** — editing forms operate on an isolated local copy inside the component. `configStore` is unchanged.
2. **Submission** — on save, `ConfigService` validates the draft, strips UI metadata, and sends it to the controller.
3. **Authoritative reload** — after the controller commits, `ConfigService` fetches the authoritative configuration and its revision.
4. **Change classification** — `ConfigService` compares the old and new configurations and classifies the change as structural or in-place.
5. **Store update and reset** — for in-place changes, `configStore` is replaced and derived views update reactively. For structural changes, the coordinated reset sequence runs before `configStore` is replaced.

## 4. Local drafts and validation

Config dialogs hold a local draft buffer. The draft is a deep copy of the entity being edited, isolated from `configStore`. Edits mutate the draft; the store is unchanged until authoritative reload.

`ConfigService` validates the draft before submission:

- Schema validation against the controller configuration schema.
- Limit checks (soft limits, gear ratios, IP ranges, index bounds).
- Dependency checks (axis referenced by a group, camera referenced by a conveyor).
- HMI metadata stripping (`uiKey`, `index`, `entityType` removed before serialization).

Validation failures are surfaced in the dialog with field-level errors. The controller revalidates on submission; HMI validation is an early-feedback convenience, and the controller is the final authority.

## 5. Revisioning

The controller tracks configuration revisions. The HMI uses revisions for staleness detection and command gating:

```ts
interface ConfigRevision {
  revision: string;       // opaque controller-assigned identifier
  digest?: string;        // content hash for change detection
  activatedAt: number;
}
```

- `configStore` holds the current authoritative revision.
- Commands carry `expectedConfigRevision`; the controller rejects commands issued against a stale snapshot and returns the current revision.
- Telemetry envelopes carry `configRevision`; a mismatch triggers an authoritative reload.
- The HMI displays a stale/unknown state when the revision is unavailable (disconnected, controller restart).

Revision tracking makes staleness explicit. The HMI can match the controller after a successful refresh, but it cannot guarantee freshness while disconnected or while another client changes the controller. The revision is the synchronization point.

## 6. Entity identity

A persisted controller entity and its HMI view model are different types:

```ts
type ConfigEntityType =
  | 'axis' | 'camera' | 'conveyor' | 'container'
  | 'part' | 'cycle' | 'group' | 'ethercat' | 'ethernet';

type ConfigEntityView<T> = T & {
  uiKey: string;                 // DOM/list key: `${entityType}-${index}`
  index: number;                 // collection position, not durable identity
  entityType: ConfigEntityType;  // discriminator
  entityId?: string;             // stable controller identity when available
};
```

`index` is a collection position, not a durable identity. When the controller supplies stable IDs, `entityId` is the identity and `index` remains a position. HMI-only keys (`uiKey`, `index`, `entityType`) are stripped before RPC submission and reattached after loading.

All entity stores expose a consistent collection interface:

```ts
interface EntityStore<T> {
  getAll(): ConfigEntityView<T>[];
  getByIndex(index: number): ConfigEntityView<T> | null;
  createNew(existingCount: number): T;
  add(item: T): { success: boolean; newIndex: number; error?: string };
  update(index: number, updates: Partial<T>): { success: boolean; error?: string };
  remove(index: number): { success: boolean; error?: string };
}
```

The `add` result returns `newIndex` so the dialog can open the newly created entity in edit mode. The `update` and `remove` operations use `index` for the current snapshot; a future controller-supplied `entityId` would replace index-based addressing for durable identity.

## 7. Structural-change classification

`ConfigService` classifies a configuration change before applying it. The classification determines the reset scope:

| Change type | Examples | Reset scope |
| --- | --- | --- |
| **Config-only** | Labels, non-structural parameters, display names | Config projections and affected view models |
| **Topology/mapping** | Axis/group mappings, workcell membership, frame definitions, axis count change | Config, telemetry projections, device projections, workcell state, command guards |
| **Model/kinematics** | Robot model selection, kinematic parameters, link lengths | All above plus `roboVizStore` model disposal/reload |
| **Fieldbus** | EtherCAT topology, drive mapping, slave configuration | Device state, telemetry mapping, config projections, workcell/motion guards |
| **Session** | Controller replacement, endpoint change | All controller-scoped stores and service subscriptions |

Classification is a diff between the old and new authoritative configurations. `ConfigService` compares entity counts, mappings, model identifiers, and fieldbus topology to select the scope. The classification is deterministic and logged.

## 8. Coordinated reset sequence

A structural change triggers an explicit, observable reset:

```text
1. Quiesce command submission for the affected scope.
   -> commandStore marks scope resetting; new commands rejected.

2. Stop or detach telemetry and device subscriptions.
   -> TelemetryService.stopTracking(scope); DeviceService detaches.

3. Mark affected stores resetting; clear stale projections.
   -> telemetryStore.reset(); deviceStore.reset(); workcellStore.reset().

4. Dispose affected robot models and renderer bindings.
   -> roboVizStore.disposeModel(); renderer releases geometries/materials.

5. Activate or load the new authoritative configuration.
   -> ConfigService.reloadAuthoritativeConfig(); configStore.setAuthoritativeConfig().

6. Recreate scoped stores and derived view models.
   -> Stores reinitialize from new config; view models recompute.

7. Reconnect telemetry/device subscriptions using the new revision.
   -> TelemetryService.startTracking(scope); DeviceService reattaches.

8. Re-enable commands after health and configuration checks pass.
   -> commandStore marks scope ready; JogService re-derives controls.
```

The sequence is orchestrated by `ConfigService` with the runtime coordinator. Each step is logged with the change classification and reset scope. The reset is a lifecycle event, not a hidden mutation; the operator sees the system reinitialize.

This approach avoids maintaining hidden compatibility between old and new topology. A configuration that changes axis count, group mappings, or model selection produces a clean reinitialization rather than a partially-patched reactive tree.

## 9. Reset versus hot-loading

Coordinated reset is the design choice for structural changes. Hot-patching live reactive trees — preserving component state, morphing store objects in place, incrementally updating kinematic chains — is out of scope for v1.0.

The rationale:

- Structural changes are infrequent (configuration activation, not per-frame).
- A clean reset is simpler to reason about, test, and debug than incremental morphing.
- The operator expects a configuration change to take effect atomically; a visible reinitialization matches that expectation.
- Reset scope is classified, so config-only changes (labels, limits) update in place without a full reset.

Non-structural changes update `configStore` in place; derived view models recompute reactively. `ConfigService` classifies the change and selects the path. The classification logic is the single decision point.

## 10. Jog normalization from configuration

The jog panel derives controls from the authoritative configuration snapshot. Two distinct concepts are normalized separately:

**Physical axes** — configured drives and kinematic joints from `config.axes` and group mappings (`groups[].axs_idx_vec`). Each physical axis has a kind (linear/rotary), role (kinematic joint / conveyor drive / auxiliary), unit (mm/deg), and optional drive reference.

**World degrees of freedom** — the Cartesian command dimensions declared by `groups[].world_type`: `XYZ`, `XYZRz`, or `XYZRxyz`. World DOFs are the command and display dimensions for Cartesian jogging.

The world-jog canvas consumes `WorldDofDescriptor[]`; the axis jog tab consumes `PhysicalAxisDescriptor[]`. The HMI does not infer `Rx` or `Ry` from the physical axis array. A Delta robot may have several rotary physical joints while exposing only `XYZRz` as its world command space.

```ts
type AxisKind = 'linear' | 'rotary';
type AxisRole = 'kinematic_joint' | 'conveyor_drive' | 'auxiliary';
type WorldDof = 'x' | 'y' | 'z' | 'rx' | 'ry' | 'rz';

interface PhysicalAxisDescriptor {
  configIndex: number;
  kind: AxisKind;
  role: AxisRole;
  unit: 'mm' | 'deg';
  driveRef?: number;
  kinematicRef?: { groupIndex: number; jointIndex: number };
}

interface WorldDofDescriptor {
  key: WorldDof;
  kind: 'linear' | 'rotary';
  unit: 'mm' | 'deg';
  available: boolean;
}
```

Legacy defaults until the controller schema adds explicit metadata:

- `axis.linear === true` → `kind: 'linear'`, unit `mm`; otherwise → `kind: 'rotary'`, unit `deg`.
- `axis.slv_idx` → `driveRef`; absence means virtual/unassigned.
- An axis in `groups[].axs_idx_vec` is a `kinematic_joint`; its array position is the joint index. An axis outside that mapping is `auxiliary` (conveyor drive is the expected example).
- `groups[].world_type`: `XYZ` → `x,y,z`; `XYZRz` → `x,y,z,rz`; `XYZRxyz` → `x,y,z,rx,ry,rz`. Missing or unknown → `XYZRz` fallback with a visible configuration warning.

Jog controls have zero container coupling. Containers and fixtures are passive geometry; `JogService` and the jog panel interact with robot axes and conveyor axes only (see [08-workcell-domain.md](./08-workcell-domain.md)).

## 11. Configuration refresh triggers

`ConfigService.reloadAuthoritativeConfig()` is called at explicit lifecycle points:

- Initial controller connection.
- Configuration load or activation.
- Successful backend configuration save.
- Controller reconnect or controller restart.
- Explicit user refresh action.
- A future `config.changed` event or changed `configRevision` reported by the controller.

The jog panel does not watch or poll the backend configuration. It derives its view model from the current `configStore` snapshot. A configuration refresh replaces the store snapshot once; all consumers update through normal Svelte reactivity. This distinguishes reactive rendering (local derivation) from backend configuration synchronization (explicit refresh) from live telemetry synchronization (continuous position tracking).

## 12. Recovery and conflicts

| Condition | Detection | Recovery |
| --- | --- | --- |
| Stale revision | Command rejected with current revision; telemetry revision mismatch | Reload authoritative config; resubmit with new revision |
| Controller restart | Session drop; heartbeat failure | Re-establish session; reload config; reset all controller-scoped stores |
| HMI restart | Fresh session | Connect; load config; initialize stores; start telemetry |
| Concurrent edit (another client) | Revision mismatch on save | Reload authoritative; surface conflict; operator re-applies draft or discards |
| Validation rejection | Controller returns error with field detail | Surface in dialog; operator corrects; resubmit |
| Activation failure | Controller rejects activation | Retain previous config; surface error; operator investigates |

Recovery is explicit and revision-aware. The HMI does not silently reconcile conflicting configurations; it surfaces the conflict and lets the operator decide. The controller remains the authority; the HMI reloads and reinitializes.

## 13. Cross-references

- [01-macro-architecture.md](./01-macro-architecture.md) — overview and index
- [06-service-architecture.md](./06-service-architecture.md) — ConfigService responsibilities and interface
- [05-hmi-data-layer.md](./05-hmi-data-layer.md) — store reset semantics, reactive isolation
- [08-workcell-domain.md](./08-workcell-domain.md) — workcell scope, conveyor/fixture domain
- [09-visualization-architecture.md](./09-visualization-architecture.md) — model disposal/reload on structural change
- [03-command-lifecycle.md](./03-command-lifecycle.md) — expectedConfigRevision gating
- [04-telemetry-architecture.md](./04-telemetry-architecture.md) — configRevision in telemetry envelope
