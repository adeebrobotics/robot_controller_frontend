use rocket::serde::{Serialize, Deserialize};

pub const MOTN_ERR_ALARM_OFFSET: u16 = 0x1000;

#[repr(u16)]
#[derive(Debug, PartialEq, Clone, Copy)]
pub enum MotnErr {
    NetworkError   = 0x1001, // Network error
    InvalidAxsIdx  = 0x1002, // invalid axis index
    InvalidGrpIdx  = 0x1003, // invalid group index
    InvalidCnvIdx  = 0x1004, // invalid conveyor index
    InvalidCntIdx  = 0x1005, // invalid container index
    InvalidPrtIdx  = 0x1006, // invalid part index
    InvalidCamIdx  = 0x1007, // invalid camera index
    InvalidBitOff  = 0x1008, // invalid digital io bit offset
    AxsIdxNotInGrp = 0x1009, // axis index not in group
    NotServoedOn   = 0x100A, // i.e motion commanded while not servoed on
    JointPosLimits = 0x100B,
    JointVelLimits = 0x100C,
    _JointTrqLimits= 0x100D,
    WorldPosLimits = 0x100E,
    _WorldVelLimits= 0x100F,
    _WorldTrqLimits= 0x1010,
    SmallTrajDrpd  = 0x1011, // Small or zero length trajectory append dropped
    MotionRunning  = 0x1012, // i.e servo off commanded while motion running
    AxsGrpCmdMix   = 0x1013, // axis and group command traj attempting to move the same axis
    CnvPrtNotFound = 0x1014, // conveyor part not found
    CnvSpdNotSet   = 0x1015, // conveyor speed not initialized
    CnvExcedGrpSpd = 0x1016, // conveyor speed exceeds group speed, it is not possible for the robot to catch up with or to track the conveyor
    CnvIntrNonCnvg = 0x1017, // conveyor intercept solution did not converge, often due to conveyor running too fast relative to the robot
    CnvXVelAccExcd = 0x1018, // conveyor vert traj failed, max x vel/acc required during move exceeded
    MotnAlrmPrsent = 0x1019, // move append while an alarm present
    VelMoveCurrRun = 0x101A, // move append while a vel move is running
    AppndJntToWrld = 0x101B, // move append joint traj to a world trajectory on a group that has non unique inv kin solution, is not allowed
    QuickStopRunig = 0x101C, // quick stop append traj failed, quick stop already running
    _MotCmdMismatch= 0x101D, // motion command mismatch
    FwdKinUnreach  = 0x101E, // forward kinematics unreachable
    InvKinNonCnvg  = 0x101F, // inverse kinematics non convergent
    InvKinUnreach  = 0x1020, // inverse kinematics unreachable
    _InvKinSnglrty = 0x1021, // inverse kinematics singularity
    NoEndEffConfig = 0x1022, // no end effector config available
    CntPrtFillConf = 0x1023, // a container was being filled by parts of one type, and then was switched to another part type before getting full
    CntAlreadyFull = 0x1024, // a dropoff with auto fill was made while the container is already full
    CntAlreadyEmpt = 0x1025, // a pickup  with auto empty was made while the container is already empty
    CntFillIdxInva = 0x1026, // container fill index invalid
    SpdPrcnSetZero = 0x1027, // spd percent can't be zero
    EmergnStopPrsd = 0x1028, // Emergency stop pressed
    MotionAxisFalt = 0x1029, // Moion axis internal fault occured
    CalbLetrNotFnd = 0x102A, // Calibration letter not found
    CamCfgIdNotFnd = 0x102B, // Camera Id provided in the config file not found
    InvFixdImgPath = 0x102C, // Camera fixed image path provided in the config file invalid or not found
    CntlResetRequr = 0x102D, // Controller reset required to complete command

    UnspecifiedErr = 0x1FFF, // unspecified motion error
}

impl Into<u16> for MotnErr {
    fn into(self) -> u16 {
        self as u16
    }
}

pub fn motn_err_to_alarm_code(motn_err: MotnErr) -> u16 {
    motn_err as u16 + MOTN_ERR_ALARM_OFFSET
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct MotnCmdData {

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisData {
    pub axs_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisBoolData {
    pub axs_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupData {
    pub grp_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupBoolData {
    pub grp_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvPickupData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub prt_idx: usize,
    pub label:   String,
    pub drop_rz: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvDropoffData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub prt_idx: usize,
    pub drop_rz: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupContDropoffData {
    pub grp_idx: usize,
    pub cnt_idx: usize,
    pub prt_idx: usize,
    pub drop_rz: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupContPickupData {
    pub grp_idx: usize,
    pub cnt_idx: usize,
    pub prt_idx: usize,
    pub drop_rz: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupContPickupIdxData {
    pub grp_idx: usize,
    pub cnt_idx: usize,
    pub prt_idx: usize,
    pub drop_rz: f64,
    pub i_idx:   usize,
    pub j_idx:   usize,
    pub k_idx:   usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMovePosData {
    pub axs_idx: usize,
    pub end_pos: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMoveVelData {
    pub axs_idx: usize,
    pub end_vel: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMoveRelData {
    pub axs_idx: usize,
    pub rel_pos: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisCurrPosData {
    pub axs_idx:  usize,
    pub curr_pos: f64,

    pub cmd_idx:  usize,
    pub rslt:     u16,
    pub done:     bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisDigData {
    pub axs_idx:  usize,
    pub bit_off:  u8,
    pub val:      bool,

    pub cmd_idx:  usize,
    pub rslt:     u16,
    pub done:     bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisAlarmsData {
    pub axs_idx: usize,
    pub alarms:  Vec<u16>,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisSleepData {
    pub axs_idx: usize,
    pub t_tot:   f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisSpdPrcnData {
    pub axs_idx: usize,
    pub prcn:    u8,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupMovePosData {
    pub grp_idx:    usize,
    pub end_pos:    Vec<f64>,
    pub coord_type: String,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupMoveRelData {
    pub grp_idx:    usize,
    pub rel_pos:    Vec<f64>,
    pub coord_type: String,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvData {
    pub grp_idx: usize,
    pub cnv_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupContData {
    pub grp_idx: usize,
    pub cnt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupBgnPosData {
    pub grp_idx:    usize,
    pub coord_type: String,
    pub bgn_pos:    Vec<f64>,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupCurrPosData {
    pub grp_idx:    usize,
    pub joint_pos:  Vec<f64>,
    pub world_pos:  Vec<f64>,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupDigData {
    pub grp_idx:  usize,
    pub axs_idx:  usize,
    pub bit_off:  u8,
    pub val:      bool,

    pub cmd_idx:  usize,
    pub rslt:     u16,
    pub done:     bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupAlarmsData {
    pub grp_idx: usize,
    pub alarms:  Vec<u16>,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupSleepData {
    pub grp_idx: usize,
    pub t_tot:   f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupSpdPrcnData {
    pub grp_idx: usize,
    pub prcn:    u8,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct _ConvData {
    pub cnv_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ConvCamData {
    pub cnv_idx: usize,
    pub cam_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ContCamData {
    pub cnt_idx: usize,
    pub cam_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvCamData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub cam_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupContCamData {
    pub grp_idx: usize,
    pub cnt_idx: usize,
    pub cam_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ConvSpdData {
    pub cnv_idx: usize,
    pub cnv_spd: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ContData {
    pub cnt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ContPartData {
    pub cnt_idx: usize,
    pub prt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ContBoolData {
    pub cnt_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ContPartBoolData {
    pub cnt_idx: usize,
    pub prt_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisStatus {
    pub curr_pos: f64,
    pub alarms:   Vec<u16>,
    pub servo_on: bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupStatus {
    pub curr_joint_pos: Vec<f64>,
    pub curr_world_pos: Vec<f64>,
    pub alarms:         Vec<u16>,
    pub servo_on:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct StatusData {
    pub axes_status:   Vec<AxisStatus>,
    pub groups_status: Vec<GroupStatus>,

    pub cmd_idx:       usize,
    pub rslt:          u16,
    pub done:          bool,
}

#[derive(Clone, PartialEq)]
pub enum MotnCmd {
    
    InitAxes                   { data: MotnCmdData },

    AxisServoOn                { data: AxisData },
    AxisServoOff               { data: AxisData },
    AxisMovePos                { data: AxisMovePosData },
    AxisMoveVel                { data: AxisMoveVelData },
    AxisMoveRel                { data: AxisMoveRelData },
    AxisMoveHome               { data: AxisData },
    AxisGetCurrPos             { data: AxisCurrPosData },
    AxisWriteDigOut            { data: AxisDigData },
    AxisReadDigIn              { data: AxisDigData },
    AxisMotionDone             { data: AxisBoolData },
    AxisQuickStop              { data: AxisData },
    AxisClearAlarms            { data: AxisData },
    AxisGetAlarms              { data: AxisAlarmsData },
    AxisZero                   { data: AxisData },
    AxisSleep                  { data: AxisSleepData },
    AxisSetSpdPrcn             { data: AxisSpdPrcnData },
    AxisGetSpdPrcn             { data: AxisSpdPrcnData },

    GroupServoOn               { data: GroupData },
    GroupServoOff              { data: GroupData },
    GroupMovePos               { data: GroupMovePosData },
    GroupMoveRel               { data: GroupMoveRelData },
    GroupMoveHome              { data: GroupData },

    GroupEndEffEngage          { data: GroupData },
    GroupEndEffEject           { data: GroupData },
    GroupEndEffClear           { data: GroupData },

    GroupConvInterceptPickup   { data: GroupConvPickupData },  // more common
    GroupConvInterceptDropoff  { data: GroupConvDropoffData }, // less common
    GroupConvDescend           { data: GroupConvData },
    GroupConvTrackPickup       { data: GroupConvData },
    GroupConvTrackDropoff      { data: GroupConvData },
    GroupConvAscend            { data: GroupConvData },
    GroupConvPickup            { data: GroupConvPickupData },
    GroupConvDropoff           { data: GroupConvDropoffData },

    GroupContInterceptDropoff  { data: GroupContDropoffData }, // more common
    GroupContInterceptPickup   { data: GroupContPickupData },  // less common
    GroupContInterceptPickupIdx{ data: GroupContPickupIdxData },
    GroupContDescend           { data: GroupContData },
    GroupContTrackDropoff      { data: GroupContData },
    GroupContTrackPickup       { data: GroupContData },
    GroupContAscend            { data: GroupContData },
    GroupContDropoff           { data: GroupContDropoffData },
    GroupContPickup            { data: GroupContPickupData },
    GroupContPickupIdx         { data: GroupContPickupIdxData },

    GroupGetBgnPos             { data: GroupBgnPosData },
    GroupGetCurrPos            { data: GroupCurrPosData },
    GroupWriteDigOut           { data: GroupDigData },
    GroupMotionDone            { data: GroupBoolData },
    GroupQuickStop             { data: GroupData },
    GroupClearAlarms           { data: GroupData },
    GroupGetAlarms             { data: GroupAlarmsData },
    GroupZero                  { data: GroupData },
    GroupSleep                 { data: GroupSleepData },
    GroupSetSpdPrcn            { data: GroupSpdPrcnData },
    GroupGetSpdPrcn            { data: GroupSpdPrcnData },

    ConvSetSpd                 { data: ConvSpdData },
    ConvGetSpd                 { data: ConvSpdData },

    ConvCalibPos               { data: ConvCamData },
    ConvCamCalibPos            { data: GroupConvCamData },

    ContCalibPos               { data: ContCamData },
    ContCamCalibPos            { data: GroupContCamData },

    ContSetEmpty               { data: ContData },
    ContSetFull                { data: ContPartData },

    ContNotEmpty               { data: ContBoolData },
    ContNotFull                { data: ContPartBoolData },

    ClearAlarms                { data: MotnCmdData },
    EmergencyStop              { data: MotnCmdData },
}