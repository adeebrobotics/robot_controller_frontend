use rocket::serde::{Deserialize, Serialize};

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