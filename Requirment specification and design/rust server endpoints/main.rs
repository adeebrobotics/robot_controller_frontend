#[macro_use] extern crate rocket;

use std::sync::{Arc, RwLock, Mutex};
use std::time::Duration;
use rocket::serde::{Serialize, Deserialize, json::Json};
use std::fs;
use std::path::Path;
use serde_yaml;
use rocket::http::Header;
use rocket::{Request, Response};
use rocket::fairing::{Fairing, Info, Kind};

mod configuration;
mod debug;
mod motion;
mod network;
mod realtime;
mod utilities;
mod vision;
mod constants;
mod routes;

use configuration::config::{get_config, get_delta_config, WorldLimitsType};
use constants::RAD_PER_DEG;
use motion::constants::*;
use motion::traj::types::CoordType;
use network::ethercat::ecat_master::EcatMaster;
use network::ethercat::ecat_cmd_rsp::EcatAsyncCmdRsp;
use network::ethercat::frame::Frame;
use realtime::cyclic_thread::{self, thrd_rt_pre_opt};
use tokio::sync;

use network::ethercat::constants::REG_ADDR_AL_STAT;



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

#[get("/ethercat")]
pub fn get_ecat_config(config: &rocket::State<Arc<RwLock<Config>>>) -> Json<EtherCAT> {
    Json(config.read().unwrap().ethercat.clone())
}


#[derive(Deserialize)]
struct SetModeRequest {
    mode: String,
}

#[derive(Deserialize)]
struct InitNetworkRequest {
    network_init: bool,
}

#[post("/set_mode", format = "json", data = "<request>")]
fn set_ecat_mode(controller: &rocket::State<Arc<RwLock<Config>>>, request: Json<SetModeRequest>) -> &'static str {

    // ecat_master.req_preop();
    // ecat_master.req_op();

    println!("Mode set to: {:?}", Some(request.mode.clone()));
    "Mode updated successfully"
}

#[post("/init_network")]
fn init_network(controller: &rocket::State<Arc<RwLock<Config>>>, ecat_master: &rocket::State<Arc<Mutex<EcatMaster>>>) -> &'static str {

    //ecat_master.lock().unwrap().init_network();
    //motn_master.init_axes(&mut ecat_master);

    println!("Network initialized: ");
    "Network initialization status updated successfully"
}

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

    async fn on_response<'r>(&self, _request: &'r Request<'_>, response: &mut Response<'r>) {

        response.set_header(Header::new("Access-Control-Allow-Origin", "http://127.0.0.1:5173"));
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

#[rocket::main]
async fn main() -> Result<(), rocket::Error> {

    let config = Arc::new(RwLock::new(get_config("app_config.yml")));

    let (tx_master_to_frame, rx_frame_from_master): (
        sync::broadcast::Sender<EcatAsyncCmdRsp>,
        sync::broadcast::Receiver<EcatAsyncCmdRsp>,
    ) = sync::broadcast::channel(5);

    let (tx_frame_to_master, rx_master_from_frame): (
        sync::broadcast::Sender<EcatAsyncCmdRsp>,
        sync::broadcast::Receiver<EcatAsyncCmdRsp>,
    ) = sync::broadcast::channel(5);

    let (tx_cyclic_to_group, rx_group_from_cyclic): (
        sync::broadcast::Sender<std::time::Instant>,
        sync::broadcast::Receiver<std::time::Instant>,
    ) = sync::broadcast::channel(5);

    let (tx_group_to_cyclic, rx_cyclic_from_group): (
        sync::broadcast::Sender<std::time::Instant>,
        sync::broadcast::Receiver<std::time::Instant>,
    ) = sync::broadcast::channel(5);

    let slv_vec = Arc::new(RwLock::new(Vec::new()));
    let axs_vec = Arc::new(Mutex::new(Vec::new()));
    
    let frame = Frame::new(config.clone(), slv_vec.clone(), rx_frame_from_master, tx_frame_to_master);

    let mut motn_master = motion::motn_master::MotnMaster::new(config.clone(), axs_vec.clone());
    let grp_len = motn_master.init_grps(rx_group_from_cyclic, tx_group_to_cyclic);

    let _handle = cyclic_thread::launch(config.clone(), frame, axs_vec.clone(), tx_cyclic_to_group, rx_cyclic_from_group, grp_len);

    let mut ecat_master = EcatMaster::new(config.clone(), slv_vec.clone(), tx_master_to_frame, rx_master_from_frame);

    ecat_master.init_network();
    motn_master.init_axes(&mut ecat_master);

    let _rocket = rocket::build()
        .manage(config)
        .manage(Arc::new(Mutex::new(motn_master)))
        .manage(Arc::new(Mutex::new(ecat_master)))
        .attach(CORS)
        .mount("/", routes![
            api,
            get_ecat_config,

            routes::axes::get_all,
            routes::axes::get_idx,
            routes::axes::append,
            routes::axes::remove_last,

            routes::groups::get_all,
            routes::groups::get_idx,
            routes::groups::append,
            routes::groups::remove_last,

            routes::cameras::get_all,
            routes::cameras::get_idx,
            routes::cameras::append,
            routes::cameras::remove_last,

            routes::conveyors::get_all,
            routes::conveyors::get_idx,
            routes::conveyors::append,
            routes::conveyors::remove_last,

            routes::parts::get_all,
            routes::parts::get_idx,
            routes::parts::append,
            routes::parts::remove_last,

            set_ecat_mode,
            init_network,

            all_options,
        ])
        .configure(rocket::Config {
            port: 5000,
            ..Default::default()
        })
        .launch()
        .await?;
    Ok(())
}
