use rocket::serde::json::Json;
use crate::config::Config;
use crate::models::groups::Group;

#[get("/groups")]
pub fn get_groups(config: &rocket::State<Config>) -> Json<Vec<Group>> {
    Json(config.groups.clone())
}