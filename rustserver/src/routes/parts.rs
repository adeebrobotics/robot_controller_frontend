use rocket::serde::json::Json;
use crate::config::Config;
use crate::models::parts::Part;

#[get("/parts")]
pub fn get_parts(config: &rocket::State<Config>) -> Json<Vec<Part>> {
    Json(config.parts.clone())
}