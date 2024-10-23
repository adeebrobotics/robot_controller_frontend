use std::sync::{Arc, RwLock};
use rocket::serde::json::Json;

use crate::configuration::config::{Config, ConveyorConfig};
use super::str_to_usize;


#[get("/conveyors")]
pub fn get_all(config: &rocket::State<Arc<RwLock<Config>>>) -> Json<Vec<ConveyorConfig>> {
    println!("get conveyors called");
    Json(config.read().unwrap().conveyors.clone())
}

#[get("/conveyors/<idx>")]
pub fn get_idx(config: &rocket::State<Arc<RwLock<Config>>>, idx: &str) -> Json<ConveyorConfig> {
    println!("get conveyor idx: {:} called", idx);
    Json(config.read().unwrap().conveyors[str_to_usize(idx)].clone())
}

#[post("/conveyors/append", format = "json", data = "<request>")]
pub fn append(config: &rocket::State<Arc<RwLock<Config>>>, request: Json<ConveyorConfig>) -> &'static str {
    config.write().unwrap().conveyors.push(request.0);
    println!("post conveyor append called");
    "conveyor appended"
}

#[post("/conveyors/remove_last")]
pub fn remove_last(config: &rocket::State<Arc<RwLock<Config>>>) -> &'static str {
    config.write().unwrap().conveyors.pop();
    println!("post remove last conveyor called");
    "last conveyor removed"
}