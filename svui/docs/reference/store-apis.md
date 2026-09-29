# Store Public APIs

Exported methods and getters for all stores.

## controllerStore

Composite facade over 12 sub-stores (config, axis, group, camera, conveyor, container, part, cycle, ethercat, ethernet, status, validation).

Source: `src/lib/stores/controller/index.svelte.ts`

### Config

| Getter / Method | Returns |
|-----------------|---------|
| `configuration` | `Controller` |
| `configVersion` | `number` |
| `configurationError()` | `string \| null` |
| `configurationErrorDetails()` | `ErrorDetails \| null` |
| `hasChanges()` | `boolean` |
| `availableConfigFiles()` | `string[]` |
| `currentConfigFile()` | `string` |
| `loadDefaultConfig()` | `Promise<void>` |
| `loadFromServer()` | `Promise<void>` |
| `writeToServer(fileName?)` | `Promise<void>` |
| `listConfigFiles()` | `Promise<string[]>` |
| `resetConfig()` | `void` |
| `getRobotModelName()` | `string` |
| `setRobotModelName(name)` | `void` |

### CRUD Operations

Same pattern for each entity type: `get*()`, `get*(idx)`, `add*(item)`, `update*(idx, item)`, `removeLast*()`.

Applies to: Axis, Group, Camera, Conveyor, Container, Part, Cycle.

Cameras additionally provide `isCameraIdDuplicate(id)` and `createNewCamera()`.

### Connection (delegated)

| Method | Returns |
|--------|---------|
| `isConnected()` | `boolean` |
| `connectionError()` | `string \| null` |
| `checkConnection()` | `Promise<{ connected, error }>` |

### Utility

| Method | Description |
|--------|-------------|
| `clearError()` | Clear config and validation errors |
| `reset()` | Reset all sub-stores |

## connection

Server connection state and heartbeat management.

Source: `src/lib/stores/system/connection.svelte.ts`

| Getter / Method | Returns |
|-----------------|---------|
| `isConnected()` | `boolean` |
| `serverAddress()` | `string` |
| `serverPort()` | `string` |
| `softwareVersion()` | `string` |
| `connectionError()` | `string \| null` |
| `lastHeartbeatTstamp()` | `number \| null` |
| `initConnection(address, port)` | `Promise<void>` |
| `getServer()` | `ServerApi` |
| `checkConnection()` | `Promise<void>` |
| `startConnectionCheck()` | `Promise<void>` |
| `stopConnectionCheck()` | `void` |
| `updateHeartbeat()` | `void` |
| `toggleConnection()` | `Promise<void>` |
| `resetError()` | `void` |
| `destroy()` | `void` |

## apiStore

Centralized request tracking and logging. Implements a circuit breaker pattern via master timeout.

Source: `src/lib/stores/system/api.svelte.ts`

| Getter / Method | Returns |
|-----------------|---------|
| `state` | `ApiStoreState` |
| `isWaiting` | `boolean` |
| `isServerAvailable` | `boolean` |
| `isServerDisabled` | `boolean` |
| `serverErrorMessage` | `string \| null` |
| `log` | `ApiLogEntry[]` |
| `pendingCount` | `number` |
| `waitClearVersion` | `number` |
| `beginRequest(method, endpoint, data?)` | `string` |
| `finishRequest(id, options)` | `void` |
| `failRequest(id, options)` | `void` |
| `clearLog()` | `void` |
| `clearWaiting()` | `void` |
| `resetServerState()` | `void` |

The `log` is a ring buffer with max 1000 entries. `waitClearVersion` increments on cancellation, causing all pending polls to abort.

## controllerStatus

Pure reactive data store for robot controller status. Receives updates from the `runtime` store and exposes derivations for positions, servo states, and alarms.

**Note:** Tracking state and the polling loop have moved to the `runtime` store (see [runtime](#runtime)). This store is pure data — it does not manage intervals.

Source: `src/lib/stores/controller/runtime/status.svelte.ts`

| Getter / Method | Returns |
|-----------------|---------|
| `currentStatus()` | `StatusData \| null` |
| `currentPosition()` | `RobotPosition \| null` |
| `selectedGroupIndex()` | `number` |
| `axesServoStatus()` | `boolean[]` |
| `axesAlarmStatus()` | `number[][]` |
| `groupServoStatus()` | `boolean` |
| `groupAlarmStatus()` | `number[]` |
| `updateStatus(status)` | `void` |
| `setSelectedGroupIndex(idx)` | `void` |
| `getAxisStatus(idx)` | `AxisStatus \| null` |
| `getGroupStatus(idx)` | `GroupStatus \| null` |
| `areAllAxesServoEnabled()` | `boolean` |
| `hasAnyAxisAlarms()` | `boolean` |

## runtime

Owns the dual-timer polling system for controller status. Manages two independent tracking modes that cannot run simultaneously.

Source: `src/lib/stores/system/runtime.svelte.ts`

### Position Tracking (User-Controlled)

High-frequency position updates that gate 3D visualization redraws.

| Getter / Method | Returns |
|-----------------|---------|
| `isPositionTracking` | `{ current: boolean }` — reactive flag indicating if position polling is active |
| `positionUpdatedAt` | `{ current: number \| null }` — timestamp of last position update, used to gate Viz3D redraws |
| `startPositionTracking()` | `void` — start position polling at 200ms (prod) / 1000ms (dev/test) |
| `stopPositionTracking()` | `void` — stop position polling and clear `positionUpdatedAt` |
| `togglePositionTracking()` | `void` — toggle position tracking state |

### Status Tracking (Automatic)

Low-frequency health monitoring that runs continuously once started. Cannot be stopped by the user.

| Getter / Method | Returns |
|-----------------|---------|
| `isStatusTrackingRunning` | `{ current: boolean }` — reactive flag indicating if status monitoring is active |
| `statusHealth` | `{ current: 'connected' \| 'disconnected' \| 'stale' }` — controller connection health |
| `startStatusTracking()` | `void` — start status polling at 5s intervals (automatic on connection) |

**Design Note:** Status tracking is started automatically when the server connection is established via `connection.checkConnection()`. It monitors for stale data (no response for 5.5s) and exposes health status for the statusbar.

### Mutual Exclusion

The two timers are mutually exclusive — only one can run at a time:
- When position tracking starts, status tracking is automatically paused
- When position tracking stops, status tracking automatically resumes
- Both timers call the same `getStatusInst()` endpoint and update `controllerStatus`
- Only position tracking sets `positionUpdatedAt` to trigger Viz3D updates

See `interval-config.md` for timing details.

## ui

Centralized UI state for the app shell. Holds flags and preferences that are not tied to the robot controller or the system runtime — things like which sidebar panel is visible and whether the viz toolbar is shown.

Source: `src/lib/stores/system/ui.svelte.ts`

| Function | Description |
|----------|-------------|
| `activePanel()` | `string \| null` — current sidebar panel ('jog', 'settings', 'scripting', 'server_state', 'ethercat') or null when collapsed |
| `isPanel(name)` | `boolean` — check if a specific panel is active |
| `setPanel(name)` | `void` — switch to a specific panel or null to collapse |
| `togglePanel(name)` | `void` — toggle a panel (if already active, collapse; otherwise show) |
| `vizToolbarVisible()` | `boolean` — whether the 3D viz toolbar is shown |
| `setVizToolbarVisible(v)` | `void` — set toolbar visibility |
| `toggleVizToolbar()` | `void` — toggle toolbar visibility |

## roboViz Store

Facade combining `model` store and `controllerStatus` position. The `startPositionTracking()` and `stopPositionTracking()` methods delegate to the `runtime` store for user-controlled position polling.

Source: `src/lib/stores/roboViz/index.svelte.ts`

| Method | Returns |
|--------|---------|
| `currentModel()` | `RobotModel \| null` |
| `modelName()` | `string \| null` |
| `loadModel(input)` | `Promise<RobotModel>` |
| `disposeModel()` | `void` |
| `currentPosition()` | `RobotPosition \| null` |
| `partOrientations()` | `RobotPartOrientations` |
| `selectedGroupIndex()` | `number` |
| `setSelectedGroupIndex(idx)` | `void` |
| `startPositionTracking()` | `void` — delegates to `runtime.startPositionTracking()` |
| `stopPositionTracking()` | `void` — delegates to `runtime.stopPositionTracking()` |
| `reset()` | `void` |

## syslog

System log for UI and backend messages.

Source: `src/lib/services/syslog.service.ts`

| Method | Description |
|--------|-------------|
| `messages` | Derived store, `SyslogMessage[]` |
| `addMessage(msg)` | Push a message |
| `log(type, message, source?)` | Type: `'info' \| 'error' \| 'success' \| 'warning'` |
| `clear()` | Clear all messages |
| `initialize()` | Add welcome messages |
