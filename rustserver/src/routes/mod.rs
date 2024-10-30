pub mod ethercat;
pub mod axes;
pub mod groups;
pub mod cameras;
pub mod conveyors;
pub mod parts;

use crate::config::Controller;
use rocket::serde::{json::Json, Serialize, Deserialize};

#[derive(Serialize, Deserialize)]
pub struct ApiResponse {
    message: String,
}

#[get("/")]
pub fn api() -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Hello from the API!".to_string(),
    })
}

#[get("/get_config")]
pub fn get_config(controller: &rocket::State<Controller>) -> Json<Controller> {
    let controller = controller.inner();
    Json(controller.clone())
}


#[post("/set_config", data = "<config>")]
pub fn set_config(controller: &rocket::State<Controller>, config: Json<Controller>) -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Done".to_string(),
    })
}