#[macro_use] extern crate rocket;

use std::sync::{Arc, Mutex};
use rocket::http::Header;
use rocket::{Request, Response};
use rocket::fairing::{Fairing, Info, Kind};
use rocket::serde::{Serialize, Deserialize, json::Json};

mod controller;
mod motion;
mod ethercat;
mod tools;
mod vision;
mod config;

use motion::*;
use ethercat::*;
use controller::ARC;

// CORS Fairing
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
        response.set_header(Header::new("Access-Control-Allow-Origin", "*"));
        response.set_header(Header::new("Access-Control-Allow-Methods", "POST, GET, PATCH, OPTIONS"));
        response.set_header(Header::new("Access-Control-Allow-Headers", "*"));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
    }
}

// Global ARC controller instance
static mut ARC_CONTROLLER: Option<Arc<Mutex<ARC>>> = None;

fn get_arc() -> Arc<Mutex<ARC>> {
    unsafe {
        ARC_CONTROLLER.as_ref().unwrap().clone()
    }
}

// Basic API endpoints
#[get("/software_version")]
fn get_software_version() -> Json<&'static str> {
    Json("dummy_server_v1.0.0")
}

#[post("/motion/init_axes", data = "<request>")]
fn init_axes(request: Json<MotnCmdData>) -> Json<MotnCmdData> {
    let arc = get_arc();
    let arc_lock = arc.lock().unwrap();
    
    // Send command through channel
    let cmd = MotnCmd::InitAxes { data: request.0 };
    let _ = arc_lock.tx_arc_to_motn.send(cmd);
    
    // Receive response
    if let Ok(response) = arc_lock.rx_arc_from_motn.recv() {
        match response {
            MotnCmd::InitAxes { data } => return Json(data),
            _ => {}
        }
    }
    
    Json(MotnCmdData { rslt: 0, done: true })
}

#[post("/motion/axis_servo_on", data = "<request>")]
fn axis_servo_on(request: Json<AxisData>) -> Json<AxisData> {
    let arc = get_arc();
    let arc_lock = arc.lock().unwrap();
    
    let cmd = MotnCmd::AxisServoOn { data: request.0 };
    let _ = arc_lock.tx_arc_to_motn.send(cmd);
    
    if let Ok(response) = arc_lock.rx_arc_from_motn.recv() {
        match response {
            MotnCmd::AxisServoOn { data } => return Json(data),
            _ => {}
        }
    }
    
    Json(AxisData::default())
}

#[post("/motion/axis_servo_off", data = "<request>")]
fn axis_servo_off(request: Json<AxisData>) -> Json<AxisData> {
    let arc = get_arc();
    let arc_lock = arc.lock().unwrap();
    
    let cmd = MotnCmd::AxisServoOff { data: request.0 };
    let _ = arc_lock.tx_arc_to_motn.send(cmd);
    
    if let Ok(response) = arc_lock.rx_arc_from_motn.recv() {
        match response {
            MotnCmd::AxisServoOff { data } => return Json(data),
            _ => {}
        }
    }
    
    Json(AxisData::default())
}

#[post("/motion/group_get_curr_pos", data = "<request>")]
fn group_get_curr_pos(request: Json<GroupCurrPosData>) -> Json<GroupCurrPosData> {
    let arc = get_arc();
    let arc_lock = arc.lock().unwrap();
    
    let cmd = MotnCmd::GroupGetCurrPos { data: request.0 };
    let _ = arc_lock.tx_arc_to_motn.send(cmd);
    
    if let Ok(response) = arc_lock.rx_arc_from_motn.recv() {
        match response {
            MotnCmd::GroupGetCurrPos { data } => return Json(data),
            _ => {}
        }
    }
    
    Json(GroupCurrPosData::default())
}

#[post("/ethercat/init_network", data = "<request>")]
fn ecat_init_network(request: Json<EcatCmdData>) -> Json<EcatCmdData> {
    let arc = get_arc();
    let arc_lock = arc.lock().unwrap();
    
    let cmd = EcatCmd::InitNetwork { data: request.0 };
    let _ = arc_lock.tx_arc_to_ecat.send(cmd);
    
    if let Ok(response) = arc_lock.rx_arc_from_ecat.recv() {
        match response {
            EcatCmd::InitNetwork { data } => return Json(data),
            _ => {}
        }
    }
    
    Json(EcatCmdData { rslt: 0, done: true })
}

#[post("/ethercat/is_link_up", data = "<request>")]
fn ecat_is_link_up(request: Json<LinkUpEcatData>) -> Json<LinkUpEcatData> {
    let arc = get_arc();
    let arc_lock = arc.lock().unwrap();
    
    let cmd = EcatCmd::IsLinkUp { data: request.0 };
    let _ = arc_lock.tx_arc_to_ecat.send(cmd);
    
    if let Ok(response) = arc_lock.rx_arc_from_ecat.recv() {
        match response {
            EcatCmd::IsLinkUp { data } => return Json(data),
            _ => {}
        }
    }
    
    Json(LinkUpEcatData::default())
}

#[launch]
fn rocket() -> _ {
    // Initialize ARC controller
    unsafe {
        ARC_CONTROLLER = Some(Arc::new(Mutex::new(ARC::new())));
    }

    rocket::build()
        .attach(CORS)
        .mount("/", routes![
            get_software_version,
            init_axes,
            axis_servo_on,
            axis_servo_off,
            group_get_curr_pos,
            ecat_init_network,
            ecat_is_link_up
        ])
}
