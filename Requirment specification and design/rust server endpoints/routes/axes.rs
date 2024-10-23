use std::sync::{Arc, RwLock};
use rocket::serde::json::Json;

use crate::configuration::config::{Config, AxisConfig};
use super::str_to_usize;


#[get("/axes")]
pub fn get_all(config: &rocket::State<Arc<RwLock<Config>>>) -> Json<Vec<AxisConfig>> {
    println!("get axes called");
    Json(config.read().unwrap().axes.clone())
}

#[get("/axes/<idx>")]
pub fn get_idx(config: &rocket::State<Arc<RwLock<Config>>>, idx: &str) -> Json<AxisConfig> {
    println!("get axis idx: {:} called", idx);
    Json(config.read().unwrap().axes[str_to_usize(idx)].clone())
}

#[post("/axes/append", format = "json", data = "<request>")]
pub fn append(config: &rocket::State<Arc<RwLock<Config>>>, request: Json<AxisConfig>) -> &'static str {
    config.write().unwrap().axes.push(request.0);
    println!("post axis append called");
    "axis appended"
}

#[post("/axes/remove_last")]
pub fn remove_last(config: &rocket::State<Arc<RwLock<Config>>>) -> &'static str {
    config.write().unwrap().axes.pop();
    println!("post remove last axis called");
    "last axis removed"
}