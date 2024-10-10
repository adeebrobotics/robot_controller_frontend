use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::axes::Axis;

#[get("/axes")]
pub fn get_axes(controller: &rocket::State<Controller>) -> Json<Vec<Axis>> {
    Json(controller.axes.clone())
}