use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::ethercat::Ethercat;

#[get("/ethercat")]
pub fn get_ethercat(controller: &rocket::State<Controller>) -> Json<Ethercat> {
    Json(controller.ethercat.clone())
}