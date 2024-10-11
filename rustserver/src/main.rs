#[macro_use] extern crate rocket;
#[macro_use] extern crate rocket_cors;

use rocket::serde::{Serialize, Deserialize, json::Json};
use std::fs;
use std::path::Path;
use serde_yaml;
use rocket_cors::{AllowedOrigins, CorsOptions};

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


use rocket::fairing::{Fairing, Info, Kind};
use rocket::http::{Header, Method, Status};
use rocket::Request;
use rocket::Response;

pub struct CORS;
#[rocket::async_trait]
impl Fairing for CORS {
    fn info(&self) -> Info {
        Info {
            name: "Add CORS headers to responses",
            kind: Kind::Response,
        }
    }

    async fn on_response<'r>(&self, request: &'r Request<'_>, response: &mut Response<'r>) {
        if request.method() == Method::Options {
            response.set_status(Status::NoContent);
            response.set_header(Header::new(
                "Access-Control-Allow-Methods",
                "POST, PATCH, GET, DELETE",
            ));
            response.set_header(Header::new("Access-Control-Allow-Headers", "*"));
        }

        response.set_header(Header::new(
            "Access-Control-Allow-Origin",
            "http://localhost:5173",
        ));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
    }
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

    // Define the allowed origins
    // let allowed_origins = AllowedOrigins::some_exact(&["http://localhost:5000"]);

    // Configure CORS options
    // let cors = CorsOptions::default()
    //     .allowed_origins(allowed_origins)
    //     .allow_credentials(true)
    //     .to_cors()
    //     .expect("error creating CORS fairing");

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
        .attach(CORS) // Attach the CORS fairing
        .configure(rocket::Config {
            port: 5000,
            ..Default::default()
        })
        .launch()
        .await?;
    Ok(())
}
