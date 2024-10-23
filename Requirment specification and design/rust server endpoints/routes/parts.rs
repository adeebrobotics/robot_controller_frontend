use std::sync::{Arc, RwLock};
use rocket::serde::json::Json;

use crate::configuration::config::{Config, PartConfig};
use super::str_to_usize;


#[get("/parts")]
pub fn get_all(config: &rocket::State<Arc<RwLock<Config>>>) -> Json<Vec<PartConfig>> {
    println!("get parts called");
    Json(config.read().unwrap().parts.clone())
}

#[get("/parts/<idx>")]
pub fn get_idx(config: &rocket::State<Arc<RwLock<Config>>>, idx: &str) -> Json<PartConfig> {
    println!("get part idx: {:} called", idx);
    Json(config.read().unwrap().parts[str_to_usize(idx)].clone())
}

#[post("/parts/append", format = "json", data = "<request>")]
pub fn append(config: &rocket::State<Arc<RwLock<Config>>>, request: Json<PartConfig>) -> &'static str {
    config.write().unwrap().parts.push(request.0);
    println!("post part append called");
    "part appended"
}

#[post("/parts/remove_last")]
pub fn remove_last(config: &rocket::State<Arc<RwLock<Config>>>) -> &'static str {
    config.write().unwrap().parts.pop();
    println!("post remove last part called");
    "last part removed"
}