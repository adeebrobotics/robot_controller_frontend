# Axis, Group, Conveyor, Container, and COE API Types

Request/response types for specific endpoint categories. Source: `src/lib/api/types/`.

---

## Axis Types

All axis responses extend `BaseResponse` (`rslt`, `done`) plus `axs_idx`.

```ts
// src/lib/api/types/axis.ts

interface AxisData extends BaseResponse {
  axs_idx: number;
}

interface AxisCurrPosData extends AxisData {
  curr_pos: number;     // float64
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

interface AxisDigOutData extends AxisData {
  bit_off: number;      // uint8 — digital output bit offset
  val: boolean;
}

interface AxisAlarmsData extends AxisData {
  alarms: number[];     // uint64[] — alarm codes
}

interface AxisSleepData extends AxisData {
  t_tot: number;        // float64 — sleep duration in seconds
}

interface AxisSpdPrcnData extends AxisData {
  prcn: number;         // uint8 — speed percentage
}

interface AxisBoolData extends AxisData {
  val: boolean;         // generic boolean (used for motion_done)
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
  val: boolean;
}

interface GroupMovePosData extends GroupData {
  end_pos: number[];    // float64[] — target position array
  coord_type: string;   // "JOINT" | "WORLD" | etc.
}

interface GroupMoveRelData extends GroupData {
  rel_pos: number[];    // float64[] — relative displacement array
  coord_type: string;
}

interface GroupDigOutData extends GroupData {
  axs_idx: number;      // which axis within the group
  bit_off: number;      // uint8
  val: boolean;
}

interface GroupBgnPosData extends GroupData {
  coord_type: string;
  bgn_pos: number[];    // float64[] — beginning position
}

interface GroupCurrPosData extends GroupData {
  joint_pos: number[];  // float64[] — current joint positions
  world_pos: number[];  // float64[] — current Cartesian positions
}

interface GroupAlarmsData extends GroupData {
  alarms: number[];     // uint64[]
}

interface GroupSleepData extends GroupData {
  t_tot: number;        // float64
}

interface GroupSpdPrcnData extends GroupData {
  prcn: number;         // uint8
}
```

---

## Conveyor Types

```ts
// src/lib/api/types/conveyor.ts

interface ConvSpdData extends BaseResponse {
  cnv_idx: number;
  cnv_spd: number;      // float64 — speed in mm/s
}

interface ConvCamData extends BaseResponse {
  cnv_idx: number;
  cam_idx: number;
}

interface ContCamData extends BaseResponse {
  cnt_idx: number;
  cam_idx: number;
}

interface GroupConvInterceptData extends GroupData {
  cnv_idx: number;
  prt_idx: number;
  label: string;
  drop_rz: number;      // float64
  found: boolean;
}

interface GroupConvData extends GroupData {
  cnv_idx: number;
  coord_type: string;
}
```

---

## Container Types

```ts
// src/lib/api/types/container.ts

interface GroupContInterceptData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
}

interface GroupContData extends GroupData {
  cnt_idx: number;
}

interface ContData extends BaseResponse {
  cnt_idx: number;
}

interface ContPartData extends ContData {
  prt_idx: number;
}

interface ContBoolData extends ContData {
  val: boolean;
}

interface ContPartBoolData extends ContPartData {
  val: boolean;
}

interface GroupContPickupIdxData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;
  i_idx: number;        // grid row index
  j_idx: number;        // grid column index
  k_idx: number;        // grid layer index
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

interface CoeNumObjectsData extends BaseResponse {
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
