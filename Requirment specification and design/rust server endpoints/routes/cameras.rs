use std::sync::{Arc, RwLock};
use rocket::serde::json::Json;

use crate::configuration::config::{Config, CameraConfig};
use super::str_to_usize;


#[get("/cameras")]
pub fn get_all(config: &rocket::State<Arc<RwLock<Config>>>) -> Json<Vec<CameraConfig>> {
    println!("get cameras called");
    Json(config.read().unwrap().cameras.clone())
}

#[get("/cameras/<idx>")]
pub fn get_idx(config: &rocket::State<Arc<RwLock<Config>>>, idx: &str) -> Json<CameraConfig> {
    println!("get camera idx: {:} called", idx);
    Json(config.read().unwrap().cameras[str_to_usize(idx)].clone())
}

#[post("/cameras/append", format = "json", data = "<request>")]
pub fn append(config: &rocket::State<Arc<RwLock<Config>>>, request: Json<CameraConfig>) -> &'static str {
    config.write().unwrap().cameras.push(request.0);
    println!("post camera append called");
    "camera appended"
}

#[post("/cameras/remove_last")]
pub fn remove_last(config: &rocket::State<Arc<RwLock<Config>>>) -> &'static str {
    config.write().unwrap().cameras.pop();
    println!("post remove last camera called");
    "last camera removed"
}