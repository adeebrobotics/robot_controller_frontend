use rocket::serde::{Serialize, Deserialize};

pub const MOTN_ALARM_ERR_OFFSET: u16 = 0x1000;

#[repr(u16)]
#[derive(Debug, PartialEq, Clone, Copy)]
pub enum MotnErr {
    NetworkError   = 0x1001, // Network error
    InvalidAxsIdx  = 0x1002, // invalid axis index
    InvalidGrpIdx  = 0x1003, // invalid group index
    InvalidCnvIdx  = 0x1004, // invalid conveyor index
    InvalidCntIdx  = 0x1005, // invalid container index
    InvalidPrtIdx  = 0x1006, // invalid part index
    NotServoedOn   = 0x1007, // i.e motion commanded while not servoed on
    JointPosLimits = 0x1008,
    JointVelLimits = 0x1009,
    JointTrqLimits = 0x100A,
    WorldPosLimits = 0x100B,
    WorldVelLimits = 0x100C,
    WorldTrqLimits = 0x100D,
    SmallTrajDrpd  = 0x100E, // Small or zero length trajectory append dropped
    MotionRunning  = 0x100F, // i.e servo off commanded while motion running
    AxsGrpCmdMix   = 0x1010, // axis and group command traj attempting to move the same axis
    CnvPrtNotFound = 0x1011, // conveyor part not found
    CnvSpdNotInit  = 0x1012, // conveyor speed not initialized
    CnvExcedGrpSpd = 0x1013, // conveyor speed exceeds group speed, it is not possible for the robot to catch up with or to track the conveyor
    CnvIntrNonCnvg = 0x1014, // conveyor intercept solution did not converge, often due to conveyor running too fast relative to the robot
    CnvXVelAccExcd = 0x1015, // conveyor vert traj failed, max x vel/acc required during move exceeded
    MotnAlrmPrsent = 0x1016, // move append while an alarm present
    VelMoveCurrRun = 0x1017, // move append while a vel move is running
    AppndJntToWrld = 0x1018, // move append joint traj to a world trajectory on a group that has non unique inv kin solution, is not allowed
    QuickStopRunig = 0x1019, // quick stop append traj failed, quick stop already running
    MotCmdMismatch = 0x101A, // motion command mismatch
    FwdKinUnreach  = 0x101B, // forward kinematics unreachable
    InvKinNonCnvg  = 0x101C, // inverse kinematics non convergent
    InvKinUnreach  = 0x101D, // inverse kinematics unreachable
    InvKinSnglrty  = 0x101E, // inverse kinematics singularity

    UnspecifiedErr = 0x1FFF, // unspecified motion error
}

impl Into<u16> for MotnErr {
    fn into(self) -> u16 {
        self as u16
    }
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct MotnCmdData {
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisData {
    pub axs_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupData {
    pub grp_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvInterceptPrcnData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub prt_idx: usize,
    pub label:   String,
    pub drop_rz: f64,
    pub prcn:    u8,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMovePosPrcnData {
    pub axs_idx: usize,
    pub end_pos: f64,
    pub prcn:    u8,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMoveVelPrcnData {
    pub axs_idx: usize,
    pub end_vel: f64,
    pub prcn:    u8,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMoveRelPrcnData {
    pub axs_idx: usize,
    pub rel_pos: f64,
    pub prcn:    u8,
    pub rslt:    u16,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisCurrPosData {
    pub axs_idx:  usize,
    pub curr_pos: f64,
    pub rslt:     u16,
    pub done:     bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisAlarmsData {
    pub axs_idx: usize,
    pub alarms:  Vec<u16>,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupMovePosPrcnData {
    pub grp_idx:    usize,
    pub end_pos:    Vec<f64>,
    pub coord_type: String,
    pub prcn:       u8,
    pub rslt:       u16,
    pub done:       bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupMoveRelPrcnData {
    pub grp_idx:    usize,
    pub rel_pos:    Vec<f64>,
    pub coord_type: String,
    pub prcn:       u8,
    pub rslt:       u16,
    pub done:       bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvPrcnData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub prcn:    u8,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupBgnPosData {
    pub grp_idx:    usize,
    pub coord_type: String,
    pub bgn_pos:    Vec<f64>,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupCurrPosData {
    pub grp_idx:    usize,
    pub joint_pos:  Vec<f64>,
    pub world_pos:  Vec<f64>,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupAlarmsData {
    pub grp_idx: usize,
    pub alarms:  Vec<u16>,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ConvSpdData {
    pub cnv_idx: usize,
    pub cnv_spd: f64,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq)]
pub enum MotnCmd {
    
    InitAxes               { data: MotnCmdData },

    AxisServoOn            { data: AxisData },
    AxisServoOff           { data: AxisData },
    AxisMovePosPrcn        { data: AxisMovePosPrcnData },
    AxisMoveVelPrcn        { data: AxisMoveVelPrcnData },
    AxisMoveRelPrcn        { data: AxisMoveRelPrcnData },
    AxisGetCurrPos         { data: AxisCurrPosData },
    AxisWaitMotionDone     { data: AxisData },
    AxisQuickStop          { data: AxisData },
    AxisClearAlarms        { data: AxisData },
    AxisGetAlarms          { data: AxisAlarmsData },
    AxisZero               { data: AxisData },

    GroupServoOn           { data: GroupData },
    GroupServoOff          { data: GroupData },
    GroupMovePosPrcn       { data: GroupMovePosPrcnData },
    GroupMoveRelPrcn       { data: GroupMoveRelPrcnData },

    GroupConvInterceptPrcn { data: GroupConvInterceptPrcnData },
    GroupConvDescendPrcn   { data: GroupConvPrcnData },
    GroupConvTrackPrcn     { data: GroupConvPrcnData },
    GroupConvAscendPrcn    { data: GroupConvPrcnData },

    GroupGetBgnPos         { data: GroupBgnPosData },
    GroupGetCurrPos        { data: GroupCurrPosData },
    GroupWaitMotionDone    { data: GroupData },
    GroupQuickStop         { data: GroupData },
    GroupClearAlarms       { data: GroupData },
    GroupGetAlarms         { data: GroupAlarmsData },
    GroupZero              { data: GroupData },

    ConvSetSpd             { data: ConvSpdData },
}