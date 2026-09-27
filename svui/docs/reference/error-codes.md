# Error Codes

Error codes produced by the API layer and UI.

---

## API Layer Errors

| Code | Source | Meaning | Recovery |
|------|--------|---------|----------|
| `NETWORK_ERROR` | `BaseApi.handleError()` | HTTP request sent, no response received | Check backend is running, verify address/port |
| `REQUEST_ERROR` | `BaseApi.handleError()` | Axios setup failed (bad config, DNS, etc.) | Check server configuration |
| `TIMEOUT` | `BaseApi.reqAndWait()` | Polling exceeded max attempts (default 40 × 50ms = 2s) | Backend command is slow or stuck |
| `CANCELLED` | `BaseApi.reqAndWait()` | `apiStore.waitClearVersion` changed during polling | User navigated away or cleared waiting |
| `MASTER_TIMEOUT` | `apiStore` | 60 seconds with pending API requests | Server is unresponsive — reset server state and refresh page |
| `UNKNOWN` | Default fallback | Unclassified error | Inspect `details` field |

---

## Backend Response Errors (rslt ≠ 0)

The backend returns `rslt` as a uint16 error code. A value of `0` means success. Non-zero values are backend-defined. Common patterns:

- `0x0000` — Success
- `0xFFFF` — Not yet executed (initial value in `reqAndWait` data payload)

Check the backend's error code documentation for specific values.

---

## Service-Level Errors

These are thrown by services when `BaseService.handleResponse()` detects failure.

| Error Message | Service | Condition |
|---------------|---------|-----------|
| `Failed to get software version` | SystemService | Backend returned error or no data |
| `Failed to load configuration from server` | configStore | Config load failed |
| `Failed to write configuration to server` | configStore | Config save failed |
| `Reset controller failed` | SystemService | `rslt != 0` or `done != true` |
| `Network initialization failed` | SystemService | |
| `Axes initialization failed` | SystemService | |
| `Failed to enter pre-operational mode` | SystemService | |
| `Failed to enter operational mode` | SystemService | |
| `Failed to get interface status` | SystemService | |
| `Failed to get slave count` | SystemService | |
| `Failed to {enable/disable} servo for axis {N}` | MotionService | |
| `Failed to move axis {N} to position {N}` | MotionService | |
| `Failed to move axis {N} with velocity {N}` | MotionService | |
| `Failed to move axis {N} by {N}` | MotionService | |
| `Failed to wait for axis {N} motion completion` | MotionService | |
| `Failed to quick stop axis {N}` | MotionService | |
| `Failed to clear alarms for axis {N}` | MotionService | |
| `Failed to get alarms for axis {N}` | MotionService | |
| `Failed to zero axis {N}` | MotionService | |
| `Failed to get position for axis {N}` | MotionService | |
| `Failed to execute emergency stop` | MotionService | |
| `Failed to clear alarms` | MotionService | |
| `Failed to move robot to home position` | MotionService | |
| `Failed to set speed for conveyor {N}` | ConveyorService | |
| `Failed to calibrate position for conveyor {N}` | ConveyorService | |
| `Failed to intercept target for group {N}` | ConveyorService | |
| `Failed to calibrate position for container {N}` | ContainerService | |
| `Invalid axis name: {name}` | JogService | Axis name doesn't match `axisN` pattern |
| `Invalid {name} index: {N}` | BaseService | Index out of bounds |

---

## Config Validation Errors

| Error | Source | Condition |
|-------|--------|-----------|
| `Failed to load robot config` | `api/config.ts` | `getConfig()` returned error |
| `Failed to write robot config` | `api/config.ts` | `saveConfig()` returned error |
| `Failed to list config files` | `api/config.ts` | `getConfigFiles()` returned error |
| `ConfigError: ...` | `api/config.ts` | Any config operation failure |

---

## RobotLoader Errors

| Error | Condition |
|-------|-----------|
| `UnsupportedRobotModelError: {type}` | Model name not in `SUPPORTED_ROBOT_MODELS` |
| `Invalid Delta model configuration: ...` | `DeltaConfig.params.modelParams` missing or malformed |
| `Model loading failed for {name}: ...` | GLTF assets failed to load |
