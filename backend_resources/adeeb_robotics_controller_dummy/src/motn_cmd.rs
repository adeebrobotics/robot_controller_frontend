use rocket::serde::{Serialize, Deserialize};

#[derive(Debug, PartialEq, Clone, Copy)]
pub enum MotnErr {
    _NetworkError   = 0x1001, // Network error
    _InvalidAxsIdx  = 0x1002, // invalid axis index
    _InvalidGrpIdx  = 0x1003, // invalid group index
    _InvalidCnvIdx  = 0x1004, // invalid conveyor index
    _InvalidCntIdx  = 0x1005, // invalid container index
    _InvalidPrtIdx  = 0x1006, // invalid part index
    _InvalidBitOff  = 0x1007, // invalid digital io bit offset
    _AxsIdxNotInGrp = 0x1008, // axis index not in group
    _NotServoedOn   = 0x1009, // i.e motion commanded while not servoed on
    _JointPosLimits = 0x100A,
    _JointVelLimits = 0x100B,
    _JointTrqLimits = 0x100C,
    _WorldPosLimits = 0x100D,
    _WorldVelLimits = 0x100E,
    _WorldTrqLimits = 0x100F,
    _SmallTrajDrpd  = 0x1010, // Small or zero length trajectory append dropped
    _MotionRunning  = 0x1011, // i.e servo off commanded while motion running
    _AxsGrpCmdMix   = 0x1012, // axis and group command traj attempting to move the same axis
    _CnvPrtNotFound = 0x1013, // conveyor part not found
    _CnvSpdNotInit  = 0x1014, // conveyor speed not initialized
    _CnvExcedGrpSpd = 0x1015, // conveyor speed exceeds group speed, it is not possible for the robot to catch up with or to track the conveyor
    _CnvIntrNonCnvg = 0x1016, // conveyor intercept solution did not converge, often due to conveyor running too fast relative to the robot
    _CnvXVelAccExcd = 0x1017, // conveyor vert traj failed, max x vel/acc required during move exceeded
    _MotnAlrmPrsent = 0x1018, // move append while an alarm present
    _VelMoveCurrRun = 0x1019, // move append while a vel move is running
    _AppndJntToWrld = 0x101A, // move append joint traj to a world trajectory on a group that has non unique inv kin solution, is not allowed
    _QuickStopRunig = 0x101B, // quick stop append traj failed, quick stop already running
    _MotCmdMismatch = 0x101C, // motion command mismatch
    _FwdKinUnreach  = 0x101D, // forward kinematics unreachable
    _InvKinNonCnvg  = 0x101E, // inverse kinematics non convergent
    _InvKinUnreach  = 0x101F, // inverse kinematics unreachable
    _InvKinSnglrty  = 0x1020, // inverse kinematics singularity
    _NoEndEffConfig = 0x1021, // no end effector config available
    _CntPrtFillConf = 0x1022, // a container was being filled by parts of one type, and then was switched to another part type before getting full
    _CntAlreadyFull = 0x1023, // a dropoff with auto fill was made while the container is already full
    _CntAlreadyEmpt = 0x1024, // a pickup  with auto empty was made while the container is already empty
    _CntFillIdxInva = 0x1025, // container fill index invalid
    _SpdPrcnSetZero = 0x1026, // spd percent can't be zero
    _EmergnStopPrsd = 0x1027, // Emergency stop pressed
    _MotionAxisFalt = 0x1028, // Moion axis internal fault occured

    _UnspecifiedErr = 0x1FFF, // unspecified motion error
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct MotnCmdData {

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for MotnCmdData {
    fn default() -> Self {
        MotnCmdData {

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisData {
    pub axs_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for AxisData {
    fn default() -> Self {
        AxisData {
            axs_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisBoolData {
    pub axs_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for AxisBoolData {
    fn default() -> Self {
        AxisBoolData {
            axs_idx: 0,
            val: true,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupData {
    pub grp_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupData {
    fn default() -> Self {
        GroupData {
            grp_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupBoolData {
    pub grp_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupBoolData {
    fn default() -> Self {
        GroupBoolData {
            grp_idx: 0,
            val: true,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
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

impl Default for GroupConvPickupData {
    fn default() -> Self {
        GroupConvPickupData {
            grp_idx: 0,
            cnv_idx: 0,
            prt_idx: 0,
            label: "".to_owned(),
            drop_rz: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupConvDropoffData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub prt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

impl Default for GroupConvDropoffData {
    fn default() -> Self {
        GroupConvDropoffData {
            grp_idx: 0,
            cnv_idx: 0,
            prt_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupContDropoffData {
    pub grp_idx: usize,
    pub cnt_idx: usize,
    pub prt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

impl Default for GroupContDropoffData {
    fn default() -> Self {
        GroupContDropoffData {
            grp_idx: 0,
            cnt_idx: 0,
            prt_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupContPickupData {
    pub grp_idx: usize,
    pub cnt_idx: usize,
    pub prt_idx: usize,
    pub drop_rz: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

impl Default for GroupContPickupData {
    fn default() -> Self {
        GroupContPickupData {
            grp_idx: 0,
            cnt_idx: 0,
            prt_idx: 0,
            drop_rz: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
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

impl Default for GroupContPickupIdxData {
    fn default() -> Self {
        GroupContPickupIdxData {
            grp_idx: 0,
            cnt_idx: 0,
            prt_idx: 0,
            drop_rz: 0.0,
            i_idx: 0,
            j_idx: 0,
            k_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisMovePosData {
    pub axs_idx: usize,
    pub end_pos: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

impl Default for AxisMovePosData {
    fn default() -> Self {
        AxisMovePosData {
            axs_idx: 0,
            end_pos: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisMoveVelData {
    pub axs_idx: usize,
    pub end_vel: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

impl Default for AxisMoveVelData {
    fn default() -> Self {
        AxisMoveVelData {
            axs_idx: 0,
            end_vel: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisMoveRelData {
    pub axs_idx: usize,
    pub rel_pos: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool
}

impl Default for AxisMoveRelData {
    fn default() -> Self {
        AxisMoveRelData {
            axs_idx: 0,
            rel_pos: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisCurrPosData {
    pub axs_idx:  usize,
    pub curr_pos: f64,

    pub cmd_idx:  usize,
    pub rslt:     u16,
    pub done:     bool,
}

impl Default for AxisCurrPosData {
    fn default() -> Self {
        AxisCurrPosData {
            axs_idx: 0,
            curr_pos: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisDigData {
    pub axs_idx:  usize,
    pub bit_off:  u8,
    pub val:      bool,

    pub cmd_idx:  usize,
    pub rslt:     u16,
    pub done:     bool,
}

impl Default for AxisDigData {
    fn default() -> Self {
        AxisDigData {
            axs_idx: 0,
            bit_off: 0,
            val: false,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisAlarmsData {
    pub axs_idx: usize,
    pub alarms:  Vec<u16>,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for AxisAlarmsData {
    fn default() -> Self {
        AxisAlarmsData {
            axs_idx: 0,
            alarms: vec![],

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisSleepData {
    pub axs_idx: usize,
    pub t_tot:   f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for AxisSleepData {
    fn default() -> Self {
        AxisSleepData {
            axs_idx: 0,
            t_tot: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisSpdPrcnData {
    pub axs_idx: usize,
    pub prcn:    u8,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for AxisSpdPrcnData {
    fn default() -> Self {
        AxisSpdPrcnData {
            axs_idx: 0,
            prcn: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupMovePosData {
    pub grp_idx:    usize,
    pub end_pos:    Vec<f64>,
    pub coord_type: String,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool
}

impl Default for GroupMovePosData {
    fn default() -> Self {
        GroupMovePosData {
            grp_idx: 0,
            end_pos: vec![],
            coord_type: "world".to_owned(),

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupMoveRelData {
    pub grp_idx:    usize,
    pub rel_pos:    Vec<f64>,
    pub coord_type: String,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool
}

impl Default for GroupMoveRelData {
    fn default() -> Self {
        GroupMoveRelData {
            grp_idx: 0,
            rel_pos: vec![],
            coord_type: "world".to_owned(),

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupConvData {
    pub grp_idx: usize,
    pub cnv_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupConvData {
    fn default() -> Self {
        GroupConvData {
            grp_idx: 0,
            cnv_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupContData {
    pub grp_idx: usize,
    pub cnt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupContData {
    fn default() -> Self {
        GroupContData {
            grp_idx: 0,
            cnt_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupBgnPosData {
    pub grp_idx:    usize,
    pub coord_type: String,
    pub bgn_pos:    Vec<f64>,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

impl Default for GroupBgnPosData {
    fn default() -> Self {
        GroupBgnPosData {
            grp_idx: 0,
            coord_type: "world".to_owned(),
            bgn_pos: vec![],

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupCurrPosData {
    pub grp_idx:    usize,
    pub joint_pos:  Vec<f64>,
    pub world_pos:  Vec<f64>,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

impl Default for GroupCurrPosData {
    fn default() -> Self {
        GroupCurrPosData {
            grp_idx: 0,
            joint_pos: vec![],
            world_pos: vec![],

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupDigData {
    pub grp_idx:  usize,
    pub axs_idx:  usize,
    pub bit_off:  u8,
    pub val:      bool,

    pub cmd_idx:  usize,
    pub rslt:     u16,
    pub done:     bool,
}

impl Default for GroupDigData {
    fn default() -> Self {
        GroupDigData {
            grp_idx: 0,
            axs_idx: 0,
            bit_off: 0,
            val: true,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupAlarmsData {
    pub grp_idx: usize,
    pub alarms:  Vec<u16>,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupAlarmsData {
    fn default() -> Self {
        GroupAlarmsData {
            grp_idx: 0,
            alarms: vec![],

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupSleepData {
    pub grp_idx: usize,
    pub t_tot:   f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupSleepData {
    fn default() -> Self {
        GroupSleepData {
            grp_idx: 0,
            t_tot: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupSpdPrcnData {
    pub grp_idx: usize,
    pub prcn:    u8,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for GroupSpdPrcnData {
    fn default() -> Self {
        GroupSpdPrcnData {
            grp_idx: 0,
            prcn: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct ConvSpdData {
    pub cnv_idx: usize,
    pub cnv_spd: f64,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for ConvSpdData {
    fn default() -> Self {
        ConvSpdData {
            cnv_idx: 0,
            cnv_spd: 0.0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct ContData {
    pub cnt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}


impl Default for ContData {
    fn default() -> Self {
        ContData {
            cnt_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct ContPartData {
    pub cnt_idx: usize,
    pub prt_idx: usize,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for ContPartData {
    fn default() -> Self {
        ContPartData {
            cnt_idx: 0,
            prt_idx: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct ContBoolData {
    pub cnt_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for ContBoolData {
    fn default() -> Self {
        ContBoolData {
            cnt_idx: 0,
            val: true,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct ContPartBoolData {
    pub cnt_idx: usize,
    pub prt_idx: usize,
    pub val:     bool,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for ContPartBoolData {
    fn default() -> Self {
        ContPartBoolData {
            cnt_idx: 0,
            prt_idx: 0,
            val: true,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct AxisStatus {
    pub curr_pos: f64,
    pub alarms:   Vec<u16>,
    pub servo_on: bool,
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct GroupStatus {
    pub curr_joint_pos: Vec<f64>,
    pub curr_world_pos: Vec<f64>,
    pub alarms:         Vec<u16>,
    pub servo_on:       bool,
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct StatusData {
    pub axes_status:   Vec<AxisStatus>,
    pub groups_status: Vec<GroupStatus>,

    pub cmd_idx:       usize,
    pub rslt:          u16,
    pub done:          bool,
}

impl Default for StatusData {
    fn default() -> Self {
        StatusData {
            axes_status: vec![],
            groups_status: vec![],

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}
