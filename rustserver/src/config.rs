use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Ethernet {
    pub prioritize_usr_space_eth_drv: bool,
}

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Ethercat {
    pub esi_file_path: String,
    pub prioritize_esi_config: bool,
    pub cycle_time: u32,
    pub shift_time: u32,
}

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Axis {
    pub enco_offst: i32,
    pub gear_ratio: f64,
    pub network_idx: Option<u32>,
}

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
pub struct Camera {
    pub id: String,
    pub exposure_time: u32,
    pub pixel_size: f64,
    pub focal_length: f64,
    pub pos: Vec<f64>,
}

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Conveyor {
    pub width: f64,
    pub length: f64,
    pub cam_idx_vec: Vec<u32>,
    pub pos: Vec<f64>,
}

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Part {
    pub width: f64,
    pub length: f64,
    pub height: f64,
    pub mass: f64,
    pub inertia_zz: f64,
    pub label: String,
    pub max_linear_error: f64,
}

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Config {
    pub ethernet: Ethernet,
    pub ethercat: Ethercat,
    pub axes: Vec<Axis>,
    pub groups: Vec<Group>,
    pub cameras: Vec<Camera>,
    pub conveyors: Vec<Conveyor>,
    pub parts: Vec<Part>,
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