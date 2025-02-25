use rocket::serde::{Serialize, Deserialize};

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisData {
    pub axs_idx: usize,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupData {
    pub grp_idx: usize,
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
    pub found:   bool,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMovePosPrcnData {
    pub axs_idx: usize,
    pub end_pos: f64,
    pub prcn:    u8,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMoveVelPrcnData {
    pub axs_idx: usize,
    pub end_vel: f64,
    pub prcn:    u8,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct AxisMoveRelPrcnData {
    pub axs_idx: usize,
    pub rel_pos: f64,
    pub prcn:    u8,
    pub done:    bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupMovePosPrcnData {
    pub grp_idx:    usize,
    pub end_pos:    Vec<f64>,
    pub coord_type: String,
    pub prcn:       u8,
    pub done:       bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupMoveRelPrcnData {
    pub grp_idx:    usize,
    pub rel_pos:    Vec<f64>,
    pub coord_type: String,
    pub prcn:       u8,
    pub done:       bool
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupConvPrcnData {
    pub grp_idx: usize,
    pub cnv_idx: usize,
    pub prcn:    u8,
    pub done:    bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupBgnPosData {
    pub grp_idx:    usize,
    pub coord_type: String,
    pub bgn_pos:    Vec<f64>,
    pub done:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct GroupCurrPosData {
    pub grp_idx:    usize,
    pub joint_pos:  Vec<f64>,
    pub world_pos:  Vec<f64>,
    pub done:       bool,
}

#[derive(Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct ConvSpdData {
    pub cnv_idx: usize,
    pub cnv_spd: f64,
    pub done:    bool,
}
