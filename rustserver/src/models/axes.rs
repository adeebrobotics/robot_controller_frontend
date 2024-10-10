use rocket::serde::{Deserialize, Serialize};
#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Axis {
    pub enco_offst: i32,
    pub gear_ratio: f64,
    pub network_idx: Option<u32>,
}