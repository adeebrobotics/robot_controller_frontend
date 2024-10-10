#[macro_use] extern crate rocket;

// use rocket::serde::{Deserialize, Serialize};
use rocket::serde::{Serialize, Deserialize, json::Json};

#[derive(Serialize, Deserialize)]
struct ApiResponse {
    message: String,
}

#[get("/")]
fn index() -> &'static str {
    "Welcome to the Rust Rocket API Server!"
}

#[get("/api")]
fn api() -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Hello from the API!".to_string(),
    })
}

#[launch]
fn rocket() -> _ {
    rocket::build().mount("/", routes![index]).mount("/api", routes![api])
}