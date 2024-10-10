use rocket::serde::{Deserialize, Serialize};
#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Conveyor {
    pub width: f64,
    pub length: f64,
    pub cam_idx_vec: Vec<u32>,
    pub pos: Vec<f64>,
}