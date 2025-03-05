use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Clone, Serialize, Copy)]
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