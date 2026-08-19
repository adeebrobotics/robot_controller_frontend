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

```
controllerStatus.startStatusTracking()
  └─> setInterval(200ms prod, 1000ms dev/test)
        └─> server.getStatusInst()
              └─> if response.timestamp > _currentStatus.timestamp
                    update status
                  else
                    skip (stale data)
```

See `interval-config.md` for details on interval values.
