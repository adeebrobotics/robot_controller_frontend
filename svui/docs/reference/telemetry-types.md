# Telemetry Data Types

Types for the real-time status polling stream returned by `getStatusInst()`.

## StatusData

The full controller status snapshot.

```ts
// src/lib/api/types/common.ts
interface StatusData extends BaseResponse {
  axes_status: AxisStatus[];
  groups_status: GroupStatus[];
}
```

## AxisStatus

```ts
interface AxisStatus {
  curr_pos: number;    // degrees (rotary) or mm (linear)
  alarms: number[];    // empty = no alarms
  servo_on: boolean;
}
```

## GroupStatus

```ts
interface GroupStatus {
  curr_joint_pos: number[];  // joint angles in degrees
  curr_world_pos: number[];  // Cartesian [x, y, z, rz, ...] in mm
  alarms: number[];
  servo_on: boolean;
}
```

## RobotPosition

Derived from `GroupStatus` — constructed by the `controllerStatus` store, not sent by the backend. Used by the 3D visualization and jog panel.

```ts
// src/lib/robo_models/interfaces/robot_model.ts
interface RobotPosition {
  worldPos: number[];     // from curr_world_pos
  jointAngles: number[];  // from curr_joint_pos
  timestamp: number;
}
```

For Delta robots, `worldPos[3]` is the RZ rotation. Serial DH models may have more elements.

## Polling Flow

The `runtime` store manages two independent timers that cannot run simultaneously. Both call `getStatusInst()` and update `controllerStatus`, but only the position timer triggers Viz3D redraws.

### Position Timer (User-Controlled, High Frequency)

```
startPositionTracking()
  └─> setInterval(200ms prod, 1000ms dev/test)
        └─> server.getStatusInst()
              └─> if response.timestamp > _currentStatus.timestamp
                    update controllerStatus
                    set positionUpdatedAt (triggers Viz3D redraw)
                  else
                    skip (stale data)
```

### Status Timer (Automatic, Low Frequency)

```
startStatusTracking() (called automatically on connection)
  └─> setInterval(5000ms all environments)
        └─> if (now - lastUpdate) > 5500ms
              set statusHealth = 'stale'
            else
              server.getStatusInst()
                └─> update controllerStatus
                    set statusHealth = 'connected'
```

### Mutual Exclusion

- When position tracking starts, the status timer is automatically paused
- When position tracking stops, the status timer automatically resumes
- Only one timer runs at a time to avoid redundant API calls
- Both timers update the same `controllerStatus` store

See `interval-config.md` for details on interval values.
