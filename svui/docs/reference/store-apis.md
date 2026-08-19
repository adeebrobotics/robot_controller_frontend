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

Real-time telemetry polling and position tracking.

Source: `src/lib/stores/controller/status.svelte.ts`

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
| `startStatusTracking()` | `void` |
| `stopStatusTracking()` | `void` |
| `getAxisStatus(idx)` | `AxisStatus \| null` |
| `getGroupStatus(idx)` | `GroupStatus \| null` |
| `areAllAxesServoEnabled()` | `boolean` |
| `hasAnyAxisAlarms()` | `boolean` |
| `getPositionData(idx?)` | `RobotPosition \| null` |

Polling intervals: 200ms in prod, 1000ms in dev/test. See `interval-config.md`.

## roboViz Store

Facade combining `model` store and `controllerStatus` position.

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
| `startPositionTracking()` | `void` |
| `stopPositionTracking()` | `void` |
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

## navigation

Left panel state.

Source: `src/lib/stores/navigation.svelte.ts`

| Function | Description |
|----------|-------------|
| `activePanel()` | `string \| null` — current panel ('jog', 'settings', 'scripting', 'server_state', 'ethercat') |
| `setActivePanel(panel)` | Switch panel |

## toolbar

Viz3D toolbar visibility.

Source: `src/lib/stores/toolbar.svelte.ts`

| Function | Description |
|----------|-------------|
| `toolbarVisible()` | `boolean` |
| `setToolbarVisible(visible)` | `void` |
