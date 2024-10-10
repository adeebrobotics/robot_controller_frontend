use rocket::serde::json::Json;
use rocket::serde::Serialize;
use crate::config::Controller;
use crate::models::ethercat::Ethercat;

// TODO: Can't we just use the Config struct here?
// #[derive(Serialize)]
// struct EthercatResponse {
//     esi_file_path: String,
//     prioritize_esi_config: bool,
//     cycle_time: u32,
//     shift_time: u32,
// }

#[get("/ethercat")]
pub fn get_ethercat(controller: &rocket::State<Controller>) -> Json<Ethercat> {
    Json(controller.ethercat.clone())
}