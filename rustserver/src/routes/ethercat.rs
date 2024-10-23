use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::ethercat::Ethercat;
use serde::Deserialize;

#[derive(Deserialize)]
pub struct SetModeRequest {
    mode: String,
}

#[get("/ethercat")]
pub fn get_ethercat(controller: &rocket::State<Controller>) -> Json<Ethercat> {
    Json(controller.ethercat.clone())
}

#[get("/get_mode")]
pub fn get_mode(controller: &rocket::State<Controller>) -> &'static str {
    println!("Mode: {:?}", "op (test output");
    "op"
}

#[post("/set_mode", format = "json", data = "<request>")]
pub fn set_mode(controller: &rocket::State<Controller>, request: Json<SetModeRequest>) -> &'static str {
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
pub fn init_network(controller: &rocket::State<Controller>) -> &'static str {
    // Update the network_init in the config
    // let mut config = controller.inner().clone(); // Clone the config to modify it
    // config.network_init = Some(request.network_init);
    // Here you would typically save the updated config back to a file or database
    // For now, we just print it to the console
    // println!("Network initialized: {:?}", config.network_init);
    println!("Network initialized: ");
    "true"
}