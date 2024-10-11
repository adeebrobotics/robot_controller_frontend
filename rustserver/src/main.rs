#[macro_use] extern crate rocket;

use rocket::serde::{Serialize, Deserialize, json::Json};
use std::fs;
use std::path::Path;
use serde_yaml;

mod models;
mod routes;
mod config;

use crate::config::Controller;
use crate::models::{axes::Axis, cameras::Camera, conveyors::Conveyor, groups::Group, parts::Part};

#[derive(Deserialize)]
struct SetModeRequest {
    mode: String,
}

#[derive(Deserialize)]
struct InitNetworkRequest {
    network_init: bool,
}

#[post("/set_mode", format = "json", data = "<request>")]
fn set_mode(controller: &rocket::State<Controller>, request: Json<SetModeRequest>) -> &'static str {
    // Update the mode in the config
    // let mut config = controller.inner().clone(); // Clone the config to modify it
    // config.mode = Some(request.mode.clone());
    // Here you would typically save the updated config back to a file or database
    // For now, we just print it to the console
    // println!("Mode set to: {:?}", config.mode);
    println!("Mode set to: {:?}", Some(request.mode.clone()));
    "Mode updated successfully"
}

#[post("/init_network")]
fn init_network(controller: &rocket::State<Controller>) -> &'static str {
    // Update the network_init in the config
    // let mut config = controller.inner().clone(); // Clone the config to modify it
    // config.network_init = Some(request.network_init);
    // Here you would typically save the updated config back to a file or database
    // For now, we just print it to the console
    // println!("Network initialized: {:?}", config.network_init);
    println!("Network initialized: ");
    "Network initialization status updated successfully"
}

#[rocket::main]
async fn main() -> Result<(), rocket::Error> {
    let controller_cfg_path = Path::new("./cfg/app_config.yml");
    let controller_cfg_content = fs::read_to_string(controller_cfg_path).expect("Failed to read config file");
    let controller: Controller = serde_yaml::from_str(&controller_cfg_content).expect("Failed to parse config");

    let _rocket = rocket::build()
        .manage(controller)
        // .mount("/", routes![index])
        .mount("/", routes![
            routes::api, 
            routes::ethercat::get_ethercat, 
            routes::axes::get_axes,
            routes::axes::remove_last_axis,
            routes::axes::get_axis,
            routes::groups::get_groups, 
            routes::cameras::get_cameras,
            routes::cameras::get_camera,
            routes::conveyors::get_conveyors, 
            routes::parts::get_parts,
            set_mode, 
            init_network 
        ])
        .configure(rocket::Config {
            port: 5000,
            ..Default::default()
        })
        .launch()
        .await?;
    Ok(())
}