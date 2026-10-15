# Error Codes

Error codes produced by the API layer, backend controller, and UI.

---

## API Layer Errors

| Code | Source | Meaning | Recovery |
|------|--------|---------|----------|
| `NETWORK_ERROR` | `BaseApi.handleError()` | HTTP request sent, no response received | Check backend is running, verify address/port |
| `REQUEST_ERROR` | `BaseApi.handleError()` | Axios setup failed (bad config, DNS, etc.) | Check server configuration |
| `TIMEOUT` | `BaseApi.reqAndWait()` | Polling exceeded max attempts (default 40 × 50ms = 2s) | Backend command is slow or stuck |
| `CANCELLED` | `BaseApi.reqAndWait()` | `apiStore.waitClearVersion` changed during polling | User navigated away or cleared waiting |
| `MASTER_TIMEOUT` | `apiStore` | 120 seconds with pending API requests | Server is unresponsive — reset server state and refresh page |
| `UNKNOWN` | Default fallback | Unclassified error | Inspect `details` field |

---

## Backend Response Errors (rslt ≠ 0)

The backend returns `rslt` as a `u16` error code. A value of `0` means success. Non-zero values indicate specific failure conditions.

- `0x0000` — Success
- `0xFFFF` — Not yet executed (initial unexecuted placeholder in command data)

### Active Alarm Codes
When real-time motion control encounters a fault condition, the active alarm code reported by `axis_get_alarms`, `group_get_alarms`, or instant queries equals `0x1000 + motn_err` (`MOTN_ERR_ALARM_OFFSET = 0x1000`). For example, `InvalidCamIdx` (`0x1007`) generates alarm code `0x2007`.

### Motion Result Error Codes (`MotnErr`)

| Error Code | Alarm Code | Rust Identifier | Meaning |
|---|---|---|---|
| `0x0000` | — | `Success` | Operation completed successfully |
| `0x1001` | `0x2001` | `NetworkError` | Network error |
| `0x1002` | `0x2002` | `InvalidAxsIdx` | Invalid axis index |
| `0x1003` | `0x2003` | `InvalidGrpIdx` | Invalid group index |
| `0x1004` | `0x2004` | `InvalidCnvIdx` | Invalid conveyor index |
| `0x1005` | `0x2005` | `InvalidCntIdx` | Invalid container index |
| `0x1006` | `0x2006` | `InvalidPrtIdx` | Invalid part index |
| `0x1007` | `0x2007` | `InvalidCamIdx` | Invalid camera index |
| `0x1008` | `0x2008` | `InvalidBitOff` | Invalid digital IO bit offset |
| `0x1009` | `0x2009` | `AxsIdxNotInGrp` | Axis index not in group |
| `0x100A` | `0x200A` | `NotServoedOn` | Motion commanded while not servoed on |
| `0x100B` | `0x200B` | `JointPosLimits` | Joint position limits reached |
| `0x100C` | `0x200C` | `JointVelLimits` | Joint velocity limits reached |
| `0x100D` | `0x200D` | `_JointTrqLimits` | Joint torque limits reached |
| `0x100E` | `0x200E` | `WorldPosLimits` | World position limits reached |
| `0x100F` | `0x200F` | `_WorldVelLimits` | World velocity limits reached |
| `0x1010` | `0x2010` | `_WorldTrqLimits` | World torque limits reached |
| `0x1011` | `0x2011` | `SmallTrajDrpd` | Small or zero length trajectory append dropped |
| `0x1012` | `0x2012` | `MotionRunning` | Servo off commanded while motion running |
| `0x1013` | `0x2013` | `AxsGrpCmdMix` | Axis and group command traj attempting to move same axis |
| `0x1014` | `0x2014` | `CnvPrtNotFound` | Conveyor part not found |
| `0x1015` | `0x2015` | `CnvSpdNotSet` | Conveyor speed not initialized |
| `0x1016` | `0x2016` | `CnvExcedGrpSpd` | Conveyor speed exceeds group speed |
| `0x1017` | `0x2017` | `CnvIntrNonCnvg` | Conveyor intercept solution did not converge |
| `0x1018` | `0x2018` | `CnvXVelAccExcd` | Conveyor vertical trajectory failed, max x vel/acc exceeded |
| `0x1019` | `0x2019` | `MotnAlrmPrsent` | Move append while an alarm present |
| `0x101A` | `0x201A` | `VelMoveCurrRun` | Move append while a velocity move is running |
| `0x101B` | `0x201B` | `AppndJntToWrld` | Append joint traj to world traj on group with non-unique inverse kinematics disallowed |
| `0x101C` | `0x201C` | `QuickStopRunig` | Quick stop append traj failed, quick stop already running |
| `0x101D` | `0x201D` | `_MotCmdMismatch` | Motion command mismatch |
| `0x101E` | `0x201E` | `FwdKinUnreach` | Forward kinematics unreachable |
| `0x101F` | `0x201F` | `InvKinNonCnvg` | Inverse kinematics non-convergent |
| `0x1020` | `0x2020` | `InvKinUnreach` | Inverse kinematics unreachable |
| `0x1021` | `0x2021` | `_InvKinSnglrty` | Inverse kinematics singularity |
| `0x1022` | `0x2022` | `NoEndEffConfig` | No end effector config available |
| `0x1023` | `0x2023` | `CntPrtFillConf` | Container being filled by parts of one type switched before getting full |
| `0x1024` | `0x2024` | `CntAlreadyFull` | Dropoff with auto-fill made while container already full |
| `0x1025` | `0x2025` | `CntAlreadyEmpt` | Pickup with auto-empty made while container already empty |
| `0x1026` | `0x2026` | `CntFillIdxInva` | Container fill index invalid |
| `0x1027` | `0x2027` | `SpdPrcnSetZero` | Speed percent cannot be zero |
| `0x1028` | `0x2028` | `EmergnStopPrsd` | Emergency stop pressed |
| `0x1029` | `0x2029` | `MotionAxisFalt` | Motion axis internal fault occurred |
| `0x102A` | `0x202A` | `CalbLetrNotFnd` | Calibration letter not found |
| `0x102B` | `0x202B` | `CamCfgIdNotFnd` | Camera ID provided in config file not found |
| `0x102C` | `0x202C` | `InvFixdImgPath` | Camera fixed image path invalid or not found |
| `0x102D` | `0x202D` | `CntlResetRequr` | Controller reset required to complete command |
| `0x1FFF` | `0x2FFF` | `UnspecifiedErr` | Unspecified motion error |

### EtherCAT Result Error Codes (`EcatErr`)

| Error Code | Rust Identifier | Meaning |
|---|---|---|
| `0x0000` | `Success` | Operation completed successfully |
| `0x0001` | `VerStrLenInsuf` | Version string length insufficient |
| `0x0002` | `InvalidSlvIdx` | Invalid slave index |
| `0x0003` | `UnInitaSlvIdx` | Uninitialized slave index |
| `0x0004` | `UnInitStatAddr` | Uninitialized station address |
| `0x0005` | `WorkCntNotIncr` | Working counter not incremented |
| `0x0006` | `FrameRecvTmOut` | Frame receive timeout |
| `0x0007` | `FrmCmdMismatch` | Frame command mismatch |
| `0x0008` | `ESIFileNotFond` | ESI file not found |
| `0x0009` | `SMDatNotFndSSI` | SM data category section not found in SSI |
| `0x000A` | `RegRspMismatch` | Register response mismatch |
| `0x000B` | `SSIMaxByteLeng` | SSI maximum byte length exceeded |
| `0x000C` | `CoEMboxMaxPoll` | Max retries reached while polling CoE SM1 response mailbox ready |
| `0x000D` | `CoEMBoxEmergnc` | CoE mailbox emergency |
| `0x000E` | `CoEMBoxAbrtCod` | CoE mailbox abort code |
| `0x000F` | `CiaOpModMaxRtr` | CiA operation mode maximum retries reached |
| `0x0010` | `EctCmdMismatch` | EtherCAT command mismatch |
| `0x0011` | `CoEObjUnsprted` | CoE object unsupported |
| `0x0FFF` | `UnspecifiedErr` | Unspecified EtherCAT error |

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
