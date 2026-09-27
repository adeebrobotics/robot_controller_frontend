# Axis, Group, Conveyor, Container, and COE API Types

Request and response types for specific endpoint categories matching the controller backend.

Source: `src/lib/api/types/` & Rust controller definitions [`motn_cmd.rs`](file:///data/web/Omar/robot_controller_frontend/backend_resources/adeeb_robotics_controller_dummy/src/motn_cmd.rs), [`ecat_cmd.rs`](file:///data/web/Omar/robot_controller_frontend/backend_resources/adeeb_robotics_controller_dummy/src/ecat_cmd.rs).

---

## Axis Types

All axis responses extend `BaseResponse` (`cmd_idx`, `rslt`, `done`) plus `axs_idx`.

```ts
// src/lib/api/types/axis.ts

interface AxisData extends BaseResponse {
  axs_idx: number;
}

interface AxisCurrPosData extends AxisData {
  curr_pos: number;     // float64 — current position in deg or mm
}

interface AxisMovePosData extends AxisData {
  end_pos: number;      // float64 — target position
}

interface AxisMoveVelData extends AxisData {
  end_vel: number;      // float64 — target velocity
}

interface AxisMoveRelData extends AxisData {
  rel_pos: number;      // float64 — relative displacement
}

interface AxisDigData extends AxisData {
  bit_off: number;      // uint8 — digital I/O bit offset
  val: boolean;         // boolean state (read or write)
}

interface AxisAlarmsData extends AxisData {
  alarms: number[];     // uint16[] — active alarm codes
}

interface AxisSleepData extends AxisData {
  t_tot: number;        // float64 — sleep duration in seconds
}

interface AxisSpdPrcnData extends AxisData {
  prcn: number;         // uint8 — speed profile percentage (1-100)
}

interface AxisBoolData extends AxisData {
  val: boolean;         // generic boolean response (e.g. motion_done)
}
```

---

## Group Types

All group responses extend `BaseResponse` plus `grp_idx`.

```ts
// src/lib/api/types/group.ts

interface GroupData extends BaseResponse {
  grp_idx: number;
}

interface GroupBoolData extends GroupData {
  val: boolean;         // generic boolean response (e.g. motion_done)
}

interface GroupMovePosData extends GroupData {
  end_pos: number[];    // float64[] — target position array
  coord_type: string;   // "Joint" | "World"
}

interface GroupMoveRelData extends GroupData {
  rel_pos: number[];    // float64[] — relative displacement array
  coord_type: string;   // "Joint" | "World"
}

interface GroupDigData extends GroupData {
  axs_idx: number;      // which axis/coupler within the cell
  bit_off: number;      // uint8
  val: boolean;
}

interface GroupBgnPosData extends GroupData {
  coord_type: string;
  bgn_pos: number[];    // float64[] — beginning position of next move in queue
}

interface GroupCurrPosData extends GroupData {
  joint_pos: number[];  // float64[] — current joint positions [deg]
  world_pos: number[];  // float64[] — current Cartesian positions [mm, deg]
}

interface GroupAlarmsData extends GroupData {
  alarms: number[];     // uint16[] — active alarm codes across group
}

interface GroupSleepData extends GroupData {
  t_tot: number;        // float64 — dwell duration in seconds
}

interface GroupSpdPrcnData extends GroupData {
  prcn: number;         // uint8 — speed profile percentage (1-100)
}
```

---

## Conveyor Types

```ts
// src/lib/api/types/conveyor.ts

interface ConvSpdData extends BaseResponse {
  cnv_idx: number;
  cnv_spd: number;      // float64 — linear speed in mm/s
}

interface ConvCamData extends BaseResponse {
  cnv_idx: number;
  cam_idx: number;
}

interface GroupConvCamData extends GroupData {
  cnv_idx: number;
  cam_idx: number;
}

interface GroupConvData extends GroupData {
  cnv_idx: number;
}

interface GroupConvPickupData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  label: string;
  drop_rz: number;      // float64 — orientation angle in group frame
}

interface GroupConvDropoffData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  drop_rz: number;      // float64 — orientation angle in group frame
}
```

---

## Container Types

```ts
// src/lib/api/types/container.ts

interface ContCamData extends BaseResponse {
  cnt_idx: number;
  cam_idx: number;
}

interface GroupContCamData extends GroupData {
  cnt_idx: number;
  cam_idx: number;
}

interface GroupContData extends GroupData {
  cnt_idx: number;
}

interface GroupContPickupData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;      // float64 — orientation angle
}

interface GroupContDropoffData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;      // float64 — orientation angle
}

interface GroupContPickupIdxData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;
  i_idx: number;        // grid row index
  j_idx: number;        // grid column index
  k_idx: number;        // grid layer index
}

interface ContData extends BaseResponse {
  cnt_idx: number;
}

interface ContPartData extends ContData {
  prt_idx: number;
}

interface ContBoolData extends ContData {
  val: boolean;         // boolean status (e.g. not empty)
}

interface ContPartBoolData extends ContPartData {
  val: boolean;         // boolean status (e.g. not full)
}
```

---

## Instant Query and Status Types

```ts
// src/lib/api/types/status.ts

interface AxisStatus {
  curr_pos: number;
  alarms: number[];
  servo_on: boolean;
}

interface GroupStatus {
  curr_joint_pos: number[];
  curr_world_pos: number[];
  alarms: number[];
  servo_on: boolean;
}

interface StatusData extends BaseResponse {
  axes_status: AxisStatus[];
  groups_status: GroupStatus[];
}
```

---

## COE (CANopen over EtherCAT) Types

```ts
// src/lib/api/types/coe.ts

interface BaseCoeData extends BaseResponse {
  slv_idx: number;      // slave index
  index: number;        // uint16 — CoE object index
  sub_index: number;    // uint8 — CoE subindex
}

interface CoeU8Data extends BaseCoeData {
  val: number;          // uint8
}

interface CoeU16Data extends BaseCoeData {
  val: number;          // uint16
}

interface CoeU32Data extends BaseCoeData {
  val: number;          // uint32
}

interface Cia402OpModeData extends BaseResponse {
  slv_idx: number;
  op_mode: number;      // uint8 — CiA 402 operation mode
}

interface CoeNumObjData extends BaseResponse {
  slv_idx: number;
  num_objects: number;
}

interface CoeObjInfoData extends BaseResponse {
  slv_idx: number;
  obj_idx: number;
  sub_index: number;
  index: number;            // e.g. 0x1000
  base_data_type: string;   // "U8", "U16", "U32", ...
  name: string;             // object name from ESI file
  access: string;           // "RO" | "RW"
  elements: number;         // number of subindices
}
```
