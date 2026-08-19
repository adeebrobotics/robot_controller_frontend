# Update Interval Configuration

Source: `src/lib/config/intervals.ts`

## getUpdateIntervals()

Returns interval configuration based on the current build environment.

```ts
function getUpdateIntervals(): {
  position: number;           // ms between status polls
  positionThreshold: number;  // ms minimum gap between actual updates
}
```

## Values by Environment

| Environment | `position` | `positionThreshold` |
|-------------|-----------|---------------------|
| `test` | 1000ms | 800ms |
| `dev` | 1000ms | 800ms |
| `build` / `release` | 200ms | 350ms |

## How They Work

The `controllerStatus` store uses both values together:

```ts
// In status tracking setInterval (every position ms):
const now = Date.now();

if ((now - lastStatusUpdateTime) > positionThreshold && !pendingStatusRequest) {
  pendingStatusRequest = true;
  const response = await server.getStatusInst();
  // update status, set lastStatusUpdateTime = response.data.timestamp
  pendingStatusRequest = false;
}
```

- `position` controls how often the `setInterval` callback fires
- `positionThreshold` prevents redundant API calls when the previous update was recent
- `pendingStatusRequest` prevents duplicate in-flight requests

In production (200ms interval, 350ms threshold), status updates at most every 350ms.

## Usage

| Store | Uses |
|-------|------|
| `controllerStatus` | `position` for setInterval, `positionThreshold` for update gating |
