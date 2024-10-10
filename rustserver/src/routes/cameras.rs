use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::cameras::Camera;

#[get("/cameras")]
pub fn get_cameras(controller: &rocket::State<Controller>) -> Json<Vec<Camera>> {
    Json(controller.cameras.clone())
}