pub mod ethercat;
pub mod axes;
pub mod groups;
pub mod cameras;
pub mod conveyors;
pub mod parts;

use rocket::serde::{json::Json, Serialize, Deserialize};
use crate::config::Controller;

#[derive(Serialize, Deserialize)]
pub struct ApiResponse {
    message: String,
}
#[get("/")]
pub fn index() -> &'static str {
    "Welcome to the Rust Rocket API Server!"
}

#[get("/")]
pub fn api() -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Hello from the API!".to_string(),
    })
}
