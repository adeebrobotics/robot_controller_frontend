use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::conveyors::Conveyor;

#[get("/conveyors")]
pub fn get_conveyors(controller: &rocket::State<Controller>) -> Json<Vec<Conveyor>> {
    Json(controller.conveyors.read().unwrap().clone())
}