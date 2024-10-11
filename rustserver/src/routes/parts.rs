use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::parts::Part;

#[get("/parts")]
pub fn get_parts(controller: &rocket::State<Controller>) -> Json<Vec<Part>> {
    Json(controller.parts.read().unwrap().clone())
}