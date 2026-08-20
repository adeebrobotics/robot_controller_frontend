# Update Interval Configuration

Source: `src/lib/config/intervals.ts`

## getUpdateIntervals()

Returns interval configuration for the dual-timer polling system based on the current build environment.

```ts
function getUpdateIntervals(): {
  position: number;           // ms between position polls (200ms prod, 1000ms dev/test)
  positionThreshold: number;  // ms minimum gap between position updates (350ms prod, 800ms dev/test)
  statusTracking: number;     // ms between status health polls (5000ms all environments)
  statusStaleTimeout: number; // ms before marking status as stale (5500ms = statusTracking + 500ms)
}
```

## Values by Environment

| Environment | `position` | `positionThreshold` | `statusTracking` | `statusStaleTimeout` |
|-------------|-----------|---------------------|------------------|----------------------|
| `test` | 1000ms | 800ms | 5000ms | 5500ms |
| `dev` | 1000ms | 800ms | 5000ms | 5500ms |
| `build` / `release` | 200ms | 350ms | 5000ms | 5500ms |

## How They Work

The `runtime` store manages two independent timers that call `getStatusInst()` and update `controllerStatus`. Only one timer runs at a time.

### Position Timer (User-Controlled)

```ts
// In position tracking setInterval (every position ms):
const now = Date.now();

if ((now - lastPositionUpdateTime) > positionThreshold && !pendingPositionRequest) {
  pendingPositionRequest = true;
  const response = await server.getStatusInst();
  // update status, set lastPositionUpdateTime = response.data.timestamp
  // set positionUpdatedAt to trigger Viz3D redraw
  pendingPositionRequest = false;
}
```

- `position` controls how often the `setInterval` callback fires
- `positionThreshold` prevents redundant API calls when the previous update was recent
- `pendingPositionRequest` prevents duplicate in-flight requests
- Updates `positionUpdatedAt` to signal Viz3D to redraw

### Status Timer (Automatic)

```ts
// In status tracking setInterval (every statusTracking ms):
const now = Date.now();

// Check for staleness
if (lastStatusUpdateTime > 0 && (now - lastStatusUpdateTime) > statusStaleTimeout) {
  statusHealth = 'stale';
  return;
}

if (!pendingStatusRequest) {
  pendingStatusRequest = true;
  const response = await server.getStatusInst();
  // update status, set lastStatusUpdateTime = response.data.timestamp
  // set statusHealth = 'connected'
  pendingStatusRequest = false;
}
```

- `statusTracking` controls how often the health check fires (5s)
- `statusStaleTimeout` determines when to mark status as stale (5.5s)
- Does NOT update `positionUpdatedAt` (Viz3D does not redraw)
- Updates `statusHealth` for statusbar display

## Usage

| Store | Uses |
|-------|------|
| `runtime` (position timer) | `position` for setInterval, `positionThreshold` for update gating |
| `runtime` (status timer) | `statusTracking` for setInterval, `statusStaleTimeout` for staleness detection |
| `controllerStatus` | Receives updates from both timers via `updateStatus()` |
