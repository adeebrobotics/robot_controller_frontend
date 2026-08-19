# Robot Model Types

Interfaces for the stateless `RobotModel` system.

Source: `src/lib/robo_models/interfaces/`

## RobotModel

The interface all robot model implementations must satisfy. Models are stateless — they provide visualization and kinematics, but position is managed externally by the `controllerStatus` store.

```ts
// src/lib/robo_models/interfaces/robot_model.ts
interface RobotModel {
  readonly modelId: string;
  readonly config: RobotConfig;

  loadAssets(): Promise<void>;
  getObject3D(): Group;
  getPartOrientations(position: any): RobotPartOrientations;
  getDefaultPosition(): RobotPosition;
  dispose(): void;
}
```

## RobotConfig

Generic configuration passed to robot models during instantiation.

```ts
// src/lib/robo_models/interfaces/robot_config.ts
interface RobotConfig<TModelParams = Record<string, any>> {
  modelId: string;
  units: string;
  params: {
    maxReach?: number;
    maxPayload?: number;
    dof?: number;
    modelParams?: TModelParams;
    [key: string]: any;
  };
  metadata?: {
    manufacturer?: string;
    model?: string;
    serialNumber?: string;
    documentation?: string;
    [key: string]: any;
  };
  visualization?: {
    defaultCameraPosition?: [number, number, number];
    defaultCameraTarget?: [number, number, number];
    showJointFrames?: boolean;
    showWorkspace?: boolean;
    [key: string]: any;
  };
}
```

## RobotPosition

Position data used throughout the application. Constructed from telemetry data by the `controllerStatus` store.

```ts
interface RobotPosition {
  worldPos: number[];     // [x, y, z] in mm
  jointAngles: number[];  // joint angles in degrees
  timestamp: number;      // Unix ms
}
```

## RobotPartOrientations

Maps part names to their 3D transforms, computed from the current position using the model's kinematics.

```ts
interface RobotPartOrientations {
  [partName: string]: Orientation | Orientation[] | undefined;
}
```

## Orientation

Position and rotation of a robot part in 3D space.

```ts
// src/lib/robo_models/interfaces/orientation.ts
import { Vector3, Quaternion } from 'three';

interface Orientation {
  o: Vector3;      // position in world coordinates
  R: Quaternion;   // rotation
}
```

## Delta-Specific Types

### DeltaPosition

Extends `RobotPosition` with RZ rotation, which is required for Delta robot visualization.

```ts
// src/lib/robo_models/delta/delta_model.ts
interface DeltaPosition extends RobotPosition {
  rz: number;  // Z-axis rotation in degrees
}
```

### DeltaParams

Model-specific parameters for Delta robot kinematics.

```ts
// src/lib/robo_models/delta/delta_config.ts
interface DeltaParams {
  base_radius: number;
  base_offset: number;
  upper_arm_length: number;
  lower_arm_length: number;
  platform_offset: number;
  platform_radius: number;
  motor_angles: [number, number, number];
}
```

## RobotModelType and Input

```ts
type RobotModelType = 'Adeeb-D1000Z' | 'KUKA-LBR-iiwa-14-R820';

type RobotModelInput = RobotModelType | RobotConfig<any>;
```

Passing a string to `RobotLoader.loadModel()` loads the model with default configuration. Passing a `RobotConfig` applies custom parameters.
