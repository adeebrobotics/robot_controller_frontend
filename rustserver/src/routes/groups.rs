use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::groups::Group;

#[get("/groups")]
pub fn get_groups(controller: &rocket::State<Controller>) -> Json<Vec<Group>> {
    Json(controller.groups.read().unwrap().clone())
}