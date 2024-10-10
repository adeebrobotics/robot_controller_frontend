use rocket::serde::json::Json;
use crate::config::Config;
use rocket::serde::Serialize;

// TODO: Can't we just use the Config struct here?
#[derive(Serialize)]
struct EthercatResponse {
    esi_file_path: String,
    prioritize_esi_config: bool,
    cycle_time: u32,
    shift_time: u32,
}

#[get("/ethercat")]
pub fn get_ethercat(config: &rocket::State<Config>) -> Json<EthercatResponse> {
    Json(EthercatResponse {
        esi_file_path: config.ethercat.esi_file_path.clone(),
        prioritize_esi_config: config.ethercat.prioritize_esi_config,
        cycle_time: config.ethercat.cycle_time,
        shift_time: config.ethercat.shift_time,
    })
}