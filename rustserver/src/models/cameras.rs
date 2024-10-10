use rocket::serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Camera {
    pub id: String,
    pub exposure_time: u32,
    pub pixel_size: f64,
    pub focal_length: f64,
    pub pos: Vec<f64>,
}