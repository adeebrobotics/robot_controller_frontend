use rocket::serde::json::Json;
use crate::config::Config;
use crate::models::cameras::Camera;

#[get("/cameras")]
pub fn get_cameras(config: &rocket::State<Config>) -> Json<Vec<Camera>> {
    Json(config.cameras.clone())
}
