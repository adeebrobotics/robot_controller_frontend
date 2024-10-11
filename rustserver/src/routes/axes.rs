use rocket::serde::json::Json;
use crate::config::Controller;
use crate::models::axes::Axis;

#[get("/axes")]
pub fn get_axes(controller: &rocket::State<Controller>) -> Json<Vec<Axis>> {
    Json(controller.axes.read().unwrap().clone())
}

#[get("/axes/<axis_id>")]
pub fn get_axis(controller: &rocket::State<Controller>, axis_id: usize) -> Json<Axis> {
    Json(controller.axes.read().unwrap()[axis_id].clone())
}

#[post("/axes/remove_last")]
pub fn remove_last_axis(controller: &rocket::State<Controller>) -> &'static str {
    // let mut axes = controller.axes.write().unwrap();
    // axes.pop();
    controller.remove_last_axis();
    "Last axis removed"
}

