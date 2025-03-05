use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::cameras::Camera;

#[get("/cameras")]
pub fn get_cameras(controller: &rocket::State<Controller>) -> Json<Vec<Camera>> {
    Json(controller.cameras.read().unwrap().clone())
}

#[get("/cameras/<camera_id>")]
pub fn get_camera(controller: &rocket::State<Controller>, camera_id: &str) -> Json<Camera> {
    Json(controller.cameras.read().unwrap().iter().find(|c| c.id == camera_id).unwrap().clone())
}
