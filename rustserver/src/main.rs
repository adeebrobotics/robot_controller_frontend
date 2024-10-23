#[macro_use] extern crate rocket;

use rocket::serde::{Deserialize, json::Json};
use std::fs;
use std::path::Path;
use serde_yaml;

mod models;
mod routes;
mod config;

use crate::config::Controller;


#[derive(Deserialize)]
struct InitNetworkRequest {
    _network_init: bool,
}


use rocket::fairing::{Fairing, Info, Kind};
use rocket::http::Header;
use rocket::Request;
use rocket::Response;

// below we add cors handling, i.e cross origin request support, see here for more details: https://stackoverflow.com/questions/62412361/how-to-set-up-cors-or-options-for-rocket-rs
// this is basically because the front end is sending requests to a server deferent from the one that served the front end files, so its a matter of security
// this should be safe because we only allow a particular ip and port to do so
// note that in the first answer in the link above, under the section Rocket 0.5, it half works, because it still causes errors messages in rust that the option route was not found
// the section on using rocket_cors in the first answer in the link above, will also not work for us because it requires rust nightly release, which is the non standard rust compiler

pub struct CORS;
#[rocket::async_trait]
impl Fairing for CORS {
    fn info(&self) -> Info {
        Info {
            name: "Add CORS headers to responses",
            kind: Kind::Response
        }
    }

    async fn on_response<'r>(&self, _request: &'r Request<'_>, response: &mut Response<'r>) {

        response.set_header(Header::new("Access-Control-Allow-Origin", "http://127.0.0.1:5173"));
        response.set_header(Header::new("Access-Control-Allow-Methods", "POST, GET, PATCH, OPTIONS"));
        response.set_header(Header::new("Access-Control-Allow-Headers", "*"));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
    }
}

// if a cross origin request is made i.e (CORS), i.e the client is sending requests to a different ip from its server, then the browser as a matter of security, will
// send a "preflight" option request with the same route, i.e if a post /axis/append request is made, the browser will send an option /axis/append request before it
// this is in order to ask the serve if its okay to propagate that request, even if a CORS policy of allow origin is provided as above
// in order not to have to create a seperate options request for every single supported request, we use a wildcard below that responds to all of these preflight requests
// the wildcard below came from the second answer here: https://stackoverflow.com/questions/62412361/how-to-set-up-cors-or-options-for-rocket-rs

// this link explains why a browser like chrome will send a preflight request: https://stackoverflow.com/questions/29954037/why-is-an-options-request-sent-and-can-i-disable-it
#[options("/<_..>")]
pub fn all_options() -> &'static str {
    "all options"
}

#[post("/set_mode", format = "json", data = "<request>")]
fn set_mode(_controller: &rocket::State<Controller>, request: Json<SetModeRequest>) -> &'static str {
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
fn init_network(_controller: &rocket::State<Controller>) -> &'static str {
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
            routes::ethercat::set_mode, 
            routes::ethercat::get_mode,
            routes::ethercat::init_network,
            all_options, // to handle preflight option requests for CORS, make sure to keep all_options at the end, just incase we want to support "real" option requests in the future!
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
