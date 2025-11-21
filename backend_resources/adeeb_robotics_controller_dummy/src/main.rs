#[macro_use] extern crate rocket;

use rocket::http::{Header, CookieJar, Cookie, SameSite, Status};
use rocket::{Request, Response};
use rocket::fairing::{Fairing, Info, Kind};
use rocket::serde::{Serialize, Deserialize, json::Json};
use rocket::fs::{FileServer, NamedFile};
use rocket::{catch, catchers};
use std::path::Path;
use serde_json;

mod motn_cmd;
mod ecat_cmd;
mod config;
mod arc_routes;

use config::*;

//////////////////////////////////////////////////////////////////////////////////////////////////////

pub fn str_to_usize(str: &str) -> usize {
    usize::from_str_radix(str, 10).unwrap()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

// below we add cors handling, i.e cross origin request support, see here for more details: https://stackoverflow.com/questions/62412361/how-to-set-up-cors-or-options-for-rocket-rs
// this is basically because the front end is sending requests to a server deferent from the one that served the front end files, so its a matter of security
// this should be safe because we only allow a particular ip and port to do so
// note that in the first answer in the link above, under the section Rocket 0.5, it half works, because it still causes errors messages in rust that the option route was not found
// the section on using rocket_cors in the first answer in the link above, will also not work for us because it requires rust nightly release, which is the non standard rust compiler

pub struct CORS;
#[rocket::async_trait]
impl Fairing for CORS {
    fn info(&self) -> Info {
        Info {
            name: "Add CORS headers to responses",
            kind: Kind::Response
        }
    }

    async fn on_response<'r>(&self, request: &'r Request<'_>, response: &mut Response<'r>) {
        // Get the origin from the request, or use a default
        // Since UI and API are now on the same origin, we can be more flexible
        let origin = request.headers().get_one("Origin")
            .map(|s| s.to_string())
            .unwrap_or_else(|| {
                // Default to same origin - construct from request
                // In Rocket 0.5.1, we can't easily get scheme from URI, so default to http
                let host = request.headers().get_one("Host").unwrap_or("localhost");
                format!("http://{}", host)
            });

        response.set_header(Header::new("Access-Control-Allow-Origin", origin));
        response.set_header(Header::new("Access-Control-Allow-Methods", "POST, GET, PATCH, OPTIONS"));
        response.set_header(Header::new("Access-Control-Allow-Headers", "*"));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
    }
}

// if a cross origin request is made i.e (CORS), i.e the client is sending requests to a different ip from its server, then the browser as a matter of security, will
// send a "preflight" option request with the same route, i.e if a post /axis/append request is made, the browser will send an option /axis/append request before it
// this is in order to ask the serve if its okay to propagate that request, even if a CORS policy of allow origin is provided as above
// in order not to have to create a seperate options request for every single supported request, we use a wildcard below that responds to all of these preflight requests
// the wildcard below came from the second answer here: https://stackoverflow.com/questions/62412361/how-to-set-up-cors-or-options-for-rocket-rs

// this link explains why a browser like chrome will send a preflight request: https://stackoverflow.com/questions/29954037/why-is-an-options-request-sent-and-can-i-disable-it
#[options("/<_..>")]
pub fn all_options() -> &'static str {
    "all options"
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

// Server configuration structures for /api/config/server route
#[derive(Serialize, Deserialize, Clone, Debug)]
struct ServerConfig {
    address: String,
    port: String,
}

#[derive(Serialize, Debug)]
struct ServerConfigResponse {
    success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    data: Option<ServerConfig>,
    #[serde(skip_serializing_if = "Option::is_none")]
    message: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<String>,
}

// Default server configuration
fn default_server_config() -> ServerConfig {
    ServerConfig {
        address: "localhost".to_string(),
        port: "5000".to_string(),
    }
}

// Helper function to parse port from string
fn parse_port(port_str: &str) -> Result<u16, ()> {
    port_str.trim().parse::<u16>().map_err(|_| ())
        .and_then(|p| if p >= 1 { Ok(p) } else { Err(()) })
}

// Validate server configuration
fn validate_server_config(config: &ServerConfig) -> bool {
    // Validate address
    let trimmed_address = config.address.trim();
    if trimmed_address.is_empty() {
        return false;
    }
    
    // Security: prevent obvious SSRF attempts
    let lower_address = trimmed_address.to_lowercase();
    if lower_address.contains("://") || lower_address.contains("@") {
        return false;
    }
    
    // Validate port - must parse to 1-65535
    parse_port(&config.port).is_ok()
}

// GET /api/config/server - Return current server configuration
#[get("/config/server", rank = 0)]
fn get_server_config(cookies: &CookieJar<'_>) -> Json<ServerConfigResponse> {
    println!("[DEBUG] GET /api/config/server called");
    
    let config = match cookies.get("server-config") {
        Some(cookie) => {
            println!("[DEBUG] Found server-config cookie: {}", cookie.value());
            match serde_json::from_str::<ServerConfig>(cookie.value()) {
                Ok(parsed_config) => {
                    if validate_server_config(&parsed_config) {
                        println!("[DEBUG] Valid config from cookie: {:?}", parsed_config);
                        parsed_config
                    } else {
                        println!("[DEBUG] Invalid config in cookie, using default");
                        default_server_config()
                    }
                }
                Err(e) => {
                    println!("[DEBUG] Failed to parse cookie JSON: {:?}, using default", e);
                    default_server_config()
                }
            }
        }
        None => {
            println!("[DEBUG] No server-config cookie found, using default");
            default_server_config()
        }
    };
    
    Json(ServerConfigResponse {
        success: true,
        data: Some(config),
        message: None,
        error: None,
    })
}

// POST /api/config/server - Update server configuration
#[post("/config/server", format = "json", rank = 0, data = "<request>")]
fn post_server_config(cookies: &CookieJar<'_>, request: Json<ServerConfig>) -> Result<Json<ServerConfigResponse>, (Status, Json<ServerConfigResponse>)> {
    println!("[DEBUG] POST /api/config/server called with: {:?}", request.0);
    
    // Validate the request
    if !validate_server_config(&request.0) {
        println!("[DEBUG] Validation failed for config: {:?}", request.0);
        return Err((
            Status::BadRequest,
            Json(ServerConfigResponse {
                success: false,
                data: None,
                message: None,
                error: Some("Invalid server configuration. Address and port are required, port must be 1-65535.".to_string()),
            })
        ));
    }
    
    // Create validated config with trimmed values
    let config = ServerConfig {
        address: request.0.address.trim().to_string(),
        port: request.0.port.trim().to_string(),
    };
    
    // Serialize config to JSON string for cookie
    let config_json = match serde_json::to_string(&config) {
        Ok(json) => json,
        Err(e) => {
            println!("[DEBUG] Failed to serialize config: {:?}", e);
            return Err((
                Status::InternalServerError,
                Json(ServerConfigResponse {
                    success: false,
                    data: None,
                    message: None,
                    error: Some("Failed to update server configuration".to_string()),
                })
            ));
        }
    };
    
    // Set cookie with 7 days expiry
    // Note: Cookie::build() takes ownership of the string, so we pass the owned String
    let cookie = Cookie::build(("server-config", config_json))
        .max_age(rocket::time::Duration::days(7))
        .path("/")
        .http_only(true)
        .secure(false)
        .same_site(SameSite::Lax);
    
    cookies.add(cookie);
    println!("[DEBUG] Server configuration updated: {:?}", config);
    
    Ok(Json(ServerConfigResponse {
        success: true,
        data: Some(config.clone()),
        message: Some(format!("Server configuration updated to {}:{}", config.address, config.port)),
        error: None,
    }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

// 404 catcher - serves 404.html for non-API routes
// This allows proper 404 handling while keeping API 404s separate
#[catch(404)]
async fn not_found(req: &Request<'_>) -> Option<NamedFile> {
    let path = req.uri().path();
    
    if path.starts_with("/api/") {
        // Let API 404s be handled normally (return None)
        None
    } else {
        // For all other 404s, serve 404.html page
        // Using string path instead of Path::new for runtime path resolution
        NamedFile::open("static/404.html").await.ok()
    }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

fn get_server_ip() -> std::net::IpAddr {
    std::net::IpAddr::from(CONFIG.read().unwrap().server.ip)
}

fn get_server_port() -> u16 {
    CONFIG.read().unwrap().server.port
}

#[rocket::main]
async fn main() -> Result<(), rocket::Error> {
    println!("Launching DUMMY ARC server software release version: {:}", arc_routes::get_sw_release_version());

    let _rocket = rocket::build()
        .attach(CORS)
        // 1. Mount /api/config/server routes first (rank 0 - highest priority)
        // These routes handle server configuration via cookies
        .mount("/api", routes![
            get_server_config,
            post_server_config,
        ])
        // 2. Mount other API routes (default rank 0)
        .mount("/api", arc_routes::get_arc_routes())
        
        // 2. Mount root path for SPA (serves all static files from static/ at root path)
        // This automatically handles MIME types and serves index.html for directories
        // FileServer serves /assets/estop_1.png from static/assets/estop_1.png automatically
        // Using string path instead of relative! macro for runtime path resolution
        .mount("/", FileServer::from("static"))
        
        // 3. Register 404 catcher for SPA fallback
        .register("/", catchers![not_found])
        
        // 4. Mount root-level routes (CORS handler)
        .mount("/", routes![
            // CORS preflight handler for all routes
            all_options,
        ])
        .configure(rocket::Config {
            address: get_server_ip(),
            port: get_server_port(),
            ..Default::default()
        })
        .launch()
        .await?;
    Ok(())
}
