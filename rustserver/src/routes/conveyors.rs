use rocket::serde::json::Json;
use crate::config::Config;
use crate::models::conveyors::Conveyor;

#[get("/conveyors")]
pub fn get_conveyors(config: &rocket::State<Config>) -> Json<Vec<Conveyor>> {
    Json(config.conveyors.clone())
}