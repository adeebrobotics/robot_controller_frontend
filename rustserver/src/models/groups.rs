use rocket::serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Group {
    pub axs_idx_vec: Vec<u32>,
    pub joint_pos_min_vec: Vec<f64>,
    pub joint_pos_max_vec: Vec<f64>,
    pub pos: Vec<f64>,
    pub world_limits_type: Option<WorldLimitsType>,
    pub group_type: Option<GroupType>,
}
#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct WorldLimitsType {
    pub z_min: f64,
    pub z_max: f64,
    pub r_xy_max: f64,
}

#[derive(Debug, Deserialize, Clone, Serialize)]
pub enum GroupType {
    Delta {
        base_radius: f64,
        base_offset: f64,
        upper_arm_length: f64,
        lower_arm_length: f64,
        platform_offset: f64,
        platform_radius: f64,
        motor_angles: Vec<f64>,
        upper_arm_mass: f64,
        lower_arm_mass: f64,
        lower_plate_mass: f64,
        upper_arm_cm_radius: f64,
        upper_arm_cm_inertia: f64,
    },
    Gantry,
}