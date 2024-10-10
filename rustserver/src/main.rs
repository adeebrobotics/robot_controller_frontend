#[macro_use] extern crate rocket;

// use rocket::serde::{Deserialize, Serialize};
use rocket::serde::{Serialize, Deserialize, json::Json};
use std::fs;
use std::path::Path;
use serde_yaml;

use crate::config::{Config, Axis, Group, Camera, Conveyor, Part};

mod config;

#[derive(Serialize, Deserialize)]
struct ApiResponse {
    message: String,
}
// TODO: Can't we just use the Config struct here?
#[derive(Serialize)]
struct EthercatResponse {
    esi_file_path: String,
    prioritize_esi_config: bool,
    cycle_time: u32,
    shift_time: u32,
}

#[derive(Deserialize)]
struct SetModeRequest {
    mode: String,
}

#[derive(Deserialize)]
struct InitNetworkRequest {
    network_init: bool,
}

#[get("/")]
fn index() -> &'static str {
    "Welcome to the Rust Rocket API Server!"
}

#[get("/")]  
fn api() -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Hello from the API!".to_string(),
    })
}

#[get("/ethercat")]
fn get_ethercat(config: &rocket::State<Config>) -> Json<EthercatResponse> {
    Json(EthercatResponse {
        esi_file_path: config.ethercat.esi_file_path.clone(),
        prioritize_esi_config: config.ethercat.prioritize_esi_config,
        cycle_time: config.ethercat.cycle_time,
        shift_time: config.ethercat.shift_time,
    })
}

#[get("/axes")]
fn get_axes(config: &rocket::State<Config>) -> Json<Vec<Axis>> {
    Json(config.axes.clone())
}

#[get("/groups")]
fn get_groups(config: &rocket::State<Config>) -> Json<Vec<Group>> {
    Json(config.groups.clone())
}

#[get("/cameras")]
fn get_cameras(config: &rocket::State<Config>) -> Json<Vec<Camera>> {
    Json(config.cameras.clone())
}

#[get("/conveyors")]
fn get_conveyors(config: &rocket::State<Config>) -> Json<Vec<Conveyor>> {
    Json(config.conveyors.clone())
}

#[get("/parts")]
fn get_parts(config: &rocket::State<Config>) -> Json<Vec<Part>> {
    Json(config.parts.clone())
}

#[post("/set_mode", format = "json", data = "<request>")]
fn set_mode(config: &rocket::State<Config>, request: Json<SetModeRequest>) -> &'static str {
    // Update the mode in the config
    // let mut config = config.inner().clone(); // Clone the config to modify it
    // config.mode = Some(request.mode.clone());
    // Here you would typically save the updated config back to a file or database
    // For now, we just print it to the console
    // println!("Mode set to: {:?}", config.mode);
    println!("Mode set to: {:?}", Some(request.mode.clone()));
    "Mode updated successfully"
}

#[post("/init_network")]
fn init_network(config: &rocket::State<Config>) -> &'static str {
    // Update the network_init in the config
    // let mut config = config.inner().clone(); // Clone the config to modify it
    // config.network_init = Some(request.network_init);
    // Here you would typically save the updated config back to a file or database
    // For now, we just print it to the console
    // println!("Network initialized: {:?}", config.network_init);
    println!("Network initialized: ");
    "Network initialization status updated successfully"
}

#[launch]
fn rocket() -> _ {
    let config_path = Path::new("./cfg/app_config.yml");
    let config_content = fs::read_to_string(config_path).expect("Failed to read config file");
    let config: Config = serde_yaml::from_str(&config_content).expect("Failed to parse config");

    rocket::build()
        .manage(config)
        // .mount("/", routes![index])
        .mount("/", routes![
            api, 
            get_ethercat, 
            get_axes, 
            get_groups, 
            get_cameras, 
            get_conveyors, 
            get_parts,
            set_mode, 
            init_network 
        ])
        .configure(rocket::Config {
            port: 5000,
            ..Default::default()
        })
}