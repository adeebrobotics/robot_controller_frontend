use rocket::serde::json::Json;
use crate::config::Config;
use crate::models::axes::Axis;

#[get("/axes")]
pub fn get_axes(config: &rocket::State<Config>) -> Json<Vec<Axis>> {
    Json(config.axes.clone())
}