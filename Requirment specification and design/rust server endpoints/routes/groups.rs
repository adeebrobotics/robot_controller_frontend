use std::sync::{Arc, RwLock};
use rocket::serde::json::Json;

use crate::configuration::config::{Config, GroupConfig};
use super::str_to_usize;


#[get("/groups")]
pub fn get_all(config: &rocket::State<Arc<RwLock<Config>>>) -> Json<Vec<GroupConfig>> {
    println!("get groups called");
    Json(config.read().unwrap().groups.clone())
}

#[get("/groups/<idx>")]
pub fn get_idx(config: &rocket::State<Arc<RwLock<Config>>>, idx: &str) -> Json<GroupConfig> {
    println!("get group idx: {:} called", idx);
    Json(config.read().unwrap().groups[str_to_usize(idx)].clone())
}

#[post("/groups/append", format = "json", data = "<request>")]
pub fn append(config: &rocket::State<Arc<RwLock<Config>>>, request: Json<GroupConfig>) -> &'static str {
    config.write().unwrap().groups.push(request.0);
    println!("post group append called");
    "group appended"
}

#[post("/groups/remove_last")]
pub fn remove_last(config: &rocket::State<Arc<RwLock<Config>>>) -> &'static str {
    config.write().unwrap().groups.pop();
    println!("post remove last group called");
    "last group removed"
}