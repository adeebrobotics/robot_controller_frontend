use serde::{Deserialize, Serialize};

use crate::models::{axes::Axis, cameras::Camera, conveyors::Conveyor, groups::Group, parts::Part};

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
pub struct Config {
    pub ethernet: Ethernet,
    pub ethercat: Ethercat,
    pub axes: Vec<Axis>,
    pub groups: Vec<Group>,
    pub cameras: Vec<Camera>,
    pub conveyors: Vec<Conveyor>,
    pub parts: Vec<Part>,
}