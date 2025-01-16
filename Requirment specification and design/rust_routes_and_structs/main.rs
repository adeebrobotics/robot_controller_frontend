#[macro_use] extern crate rocket;

use std::sync::{Arc, Mutex};
use rocket::http::Header;
use rocket::{Request, Response};
use rocket::fairing::{Fairing, Info, Kind};

extern crate tools;
extern crate ethercat;

use motion::motn_cmd::{MotnCmd, AxisData, AxisMovePosDefData, AxisMoveVelDefData, ConvSpdData, GroupConvInterceptDefData,
                           GroupData, GroupMovePosDefData, GroupConvDefData, GroupBgnPosData};
use ethercat::ecat_cmd::{EcatCmd, CoeU8Data, CoeU16Data, CoeU32Data, Cia402OpModeData};
use ethercat::frame_cmd::NumSlvsCmdRsp;
use rocket::serde::{Serialize, Deserialize, json::Json};

mod controller;
mod motion;
mod vision;

use tools::realtime::cyclic_thread;
use tools::configuration::config::{convert_config, write_config, AngleConver, Config, CONFIG};

const SW_RELEASE_VERSION: &str = "1.1.0";

#[derive(Serialize, Deserialize)]
pub struct ApiResponse {
    message: String,
}

pub fn str_to_usize(str: &str) -> usize {
    usize::from_str_radix(str, 10).unwrap()
}

#[get("/")]
pub fn api() -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Hello from rust backend realtime controller server API!".to_string(),
    })
}

#[get("/get_sw_release_version")]
pub fn get_sw_release_version() -> &'static str {
    SW_RELEASE_VERSION
}

// Note about config units:
// everthing customer facing is in degrees, such as config file and UI
// everything internal is in radians, such as the CONFIG struct
#[get("/get_config")]
fn get_config() -> Json<Config> {
    println!("get config called");
    let mut config = CONFIG.read().unwrap().clone();
    convert_config(&mut config, AngleConver::RadToDeg);
    Json(config)
}

#[post("/set_config", format = "json", data = "<request>")]
fn set_config(mut request: Json<Config>) -> &'static str {
    println!("set config called");
    convert_config(&mut request.0, AngleConver::DegToRad);
    CONFIG.write().unwrap().clone_from(&request.0);
    write_config("app_config.yml", CONFIG.read().unwrap().clone());
    "set config"
}

// #[derive(Deserialize)]
// struct SetECatModeRequest {
//     mode: String,
// }

#[derive(Serialize, Deserialize)]
struct CmdRspRslt {
    pub done: bool,
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/init_network")]
fn init_network_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::InitNetwork);
}

#[get("/init_network")]
fn init_network_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CmdRspRslt> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    Json(CmdRspRslt {done: rslt.is_ok() && rslt.unwrap() == EcatCmd::InitNetwork } )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/init_axes")]
fn init_axes_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::InitAxes);
}

#[get("/init_axes")]
fn init_axes_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CmdRspRslt> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    Json(CmdRspRslt {done: rslt.is_ok() && rslt.unwrap() == MotnCmd::InitAxes } )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/req_preop")]
fn req_preop_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::ReqPreOP);
}

#[get("/req_preop")]
fn req_preop_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CmdRspRslt> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    Json(CmdRspRslt {done: rslt.is_ok() && rslt.unwrap() == EcatCmd::ReqPreOP } )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/req_op")]
fn req_op_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::ReqOp);
}

#[get("/req_op")]
fn req_op_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CmdRspRslt> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    Json(CmdRspRslt {done: rslt.is_ok() && rslt.unwrap() == EcatCmd::ReqOp} )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_number_of_slaves")]
fn get_number_of_slaves_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::GetNumSlvs { data: NumSlvsCmdRsp::default() });
}

#[get("/get_number_of_slaves")]
fn get_number_of_slaves_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<NumSlvsCmdRsp> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::GetNumSlvs { data } => { return Json(data); },
            _ => { panic!("ecat get num slaves: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(NumSlvsCmdRsp {num_slaves: 0, success: false, done: false} )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_wr_u8", format = "json", data = "<request>")]
fn coe_wr_u8_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<CoeU8Data>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::CoeWrU8 { data: request.0 } );
}

#[get("/coe_wr_u8")]
fn coe_wr_u8_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CoeU8Data> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::CoeWrU8 { data } => { return Json(data); },
            _ => { panic!("ecat coe wr u8: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(CoeU8Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_wr_u16", format = "json", data = "<request>")]
fn coe_wr_u16_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<CoeU16Data>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::CoeWrU16 { data: request.0 } );
}

#[get("/coe_wr_u16")]
fn coe_wr_u16_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CoeU16Data> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::CoeWrU16 { data } => { return Json(data); },
            _ => { panic!("ecat coe wr u16: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(CoeU16Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_wr_u32", format = "json", data = "<request>")]
fn coe_wr_u32_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<CoeU32Data>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::CoeWrU32 { data: request.0 } );
}

#[get("/coe_wr_u32")]
fn coe_wr_u32_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CoeU32Data> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::CoeWrU32 { data } => { return Json(data); },
            _ => { panic!("ecat coe wr u32: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(CoeU32Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_rd_u8", format = "json", data = "<request>")]
fn coe_rd_u8_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<CoeU8Data>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::CoeRdU8 { data: request.0 } );
}

#[get("/coe_rd_u8")]
fn coe_rd_u8_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CoeU8Data> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::CoeRdU8 { data } => { return Json(data); },
            _ => { panic!("ecat coe rd u8: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(CoeU8Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_rd_u16", format = "json", data = "<request>")]
fn coe_rd_u16_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<CoeU16Data>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::CoeRdU16 { data: request.0 } );
}

#[get("/coe_rd_u16")]
fn coe_rd_u16_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CoeU16Data> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::CoeRdU16 { data } => { return Json(data); },
            _ => { panic!("ecat coe rd u16: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(CoeU16Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_rd_u32", format = "json", data = "<request>")]
fn coe_rd_u32_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<CoeU32Data>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::CoeRdU32 { data: request.0 } );
}

#[get("/coe_rd_u32")]
fn coe_rd_u32_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<CoeU32Data> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::CoeRdU32 { data } => { return Json(data); },
            _ => { panic!("ecat coe rd u32: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(CoeU32Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/set_cia402_op_mode", format = "json", data = "<request>")]
fn set_cia402_op_mode_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<Cia402OpModeData>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::SetCia402OpMode { data: request.0 });
}

#[get("/set_cia402_op_mode")]
fn set_cia402_op_mode_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<Cia402OpModeData> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::SetCia402OpMode { data } => { return Json(data); },
            _ => { panic!("ecat set cia402 op mode: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(Cia402OpModeData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_servo_on", format = "json", data = "<request>")]
fn axis_servo_on_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisServoOn { data: request.0 });
}

#[get("/axis_servo_on")]
fn axis_servo_on_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisServoOn { data } => { return Json(data); },
            _ => { panic!("motn axis servo on: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_servo_off", format = "json", data = "<request>")]
fn axis_servo_off_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisServoOff { data: request.0 });
}

#[get("/axis_servo_off")]
fn axis_servo_off_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisServoOff { data } => { return Json(data); },
            _ => { panic!("motn axis servo off: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_servo_on", format = "json", data = "<request>")]
fn group_servo_on_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupServoOn { data: request.0 });
}

#[get("/group_servo_on")]
fn group_servo_on_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupServoOn { data } => { return Json(data); },
            _ => { panic!("motn group servo on: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_servo_off", format = "json", data = "<request>")]
fn group_servo_off_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupServoOff { data: request.0 });
}

#[get("/group_servo_off")]
fn group_servo_off_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupServoOff { data } => { return Json(data); },
            _ => { panic!("motn group servo off: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_pos_def", format = "json", data = "<request>")]
fn axis_move_pos_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisMovePosDefData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMovePosDef { data: request.0} );
}

#[get("/axis_move_pos_def")]
fn axis_move_pos_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisMovePosDefData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMovePosDef { data } => { return Json(data); },
            _ => { panic!("motn axis move pos def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisMovePosDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_vel_def", format = "json", data = "<request>")]
fn axis_move_vel_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisMoveVelDefData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMoveVelDef { data: request.0} );
}

#[get("/axis_move_vel_def")]
fn axis_move_vel_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisMoveVelDefData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMoveVelDef { data } => { return Json(data); },
            _ => { panic!("motn axis move vel def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisMoveVelDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/set_conv_spd", format = "json", data = "<request>")]
fn set_conv_spd_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<ConvSpdData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::SetConvSpd { data: request.0 } );
}

#[get("/set_conv_spd")]
fn set_conv_spd_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<ConvSpdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::SetConvSpd { data } => { return Json(data); },
            _ => { panic!("motn set conv spd: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(ConvSpdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_pos_def", format = "json", data = "<request>")]
fn group_move_pos_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupMovePosDefData>) {
    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupMovePosDef { data: request.0 } );
}

#[get("/group_move_pos_def")]
fn group_move_pos_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupMovePosDefData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupMovePosDef { data } => { return Json(data); },
            _ => { panic!("motn group move pos def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupMovePosDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_wait_motion_done", format = "json", data = "<request>")]
fn group_wait_motion_done_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupWaitMotionDone { data: request.0 } );
}

#[get("/group_wait_motion_done")]
fn group_wait_motion_done_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupWaitMotionDone { data } => { return Json(data); },
            _ => { panic!("motn group wait motion done: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_intercept_def", format = "json", data = "<request>")]
fn group_conv_intercept_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvInterceptDefData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvInterceptDef { data: request.0 } );
}

#[get("/group_conv_intercept_def")]
fn group_conv_intercept_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvInterceptDefData> { // first bool is successful completion of intercept move, second bool is that the part was found

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvInterceptDef { data } => { return Json(data); },
            _ => { panic!("motn group conv intercept def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvInterceptDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_descend_def", format = "json", data = "<request>")]
fn group_conv_descend_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvDefData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvDescendDef { data: request.0 } );
}

#[get("/group_conv_descend_def")]
fn group_conv_descend_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvDefData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvDescendDef { data } => { return Json(data); },
            _ => { panic!("motn group conv descend def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_track_def", format = "json", data = "<request>")]
fn group_conv_track_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvDefData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvTrackDef { data: request.0 } );
}

#[get("/group_conv_track_def")]
fn group_conv_track_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvDefData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvTrackDef { data } => { return Json(data); },
            _ => { panic!("motn group conv track def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_ascend_def", format = "json", data = "<request>")]
fn group_conv_ascend_def_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvDefData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvAscendDef { data: request.0 } );
}

#[get("/group_conv_ascend_def")]
fn group_conv_ascend_def_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvDefData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvAscendDef { data } => { return Json(data); },
            _ => { panic!("motn group conv ascend def: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvDefData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_group_bgn_pos", format = "json", data = "<request>")]
fn get_group_bgn_pos_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupBgnPosData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupGetBgnPos { data: request.0 } );
}

#[get("/get_group_bgn_pos")]
fn get_group_bgn_pos_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupBgnPosData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupGetBgnPos { data } => { return Json(data); },
            _ => { panic!("motn get group bgn pos: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupBgnPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

// example post command with arguments, note that this uses blocking version of the api!
/*
#[post("/set_ecat_mode", format = "json", data = "<request>")]
fn set_ecat_mode(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<SetECatModeRequest>) -> &'static str {

    if request.mode == "preop" {
        arc.lock().unwrap().req_preop();
    }
    else if request.mode == "op" {
        arc.lock().unwrap().req_op();
    }
    else {
        println!("arc server: unidentified ecat mode requested");
    }

    println!("Mode set to: {:?}", Some(request.mode.clone()));
    "Mode updated successfully"
}
*/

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
    let arc = controller::ARC::new();

    let _rocket = rocket::build()
        .manage(Arc::new(Mutex::new(arc)))
        .attach(CORS)
        .mount("/", routes![
            api,

            get_sw_release_version,

            set_config,
            get_config,

            init_network_start,
            init_network_done,

            init_axes_start,
            init_axes_done,

            req_preop_start,
            req_preop_done,

            req_op_start,
            req_op_done,

            get_number_of_slaves_start,
            get_number_of_slaves_done,

            coe_rd_u8_start,
            coe_rd_u8_done,

            coe_rd_u16_start,
            coe_rd_u16_done,

            coe_rd_u32_start,
            coe_rd_u32_done,

            coe_wr_u8_start,
            coe_wr_u8_done,

            coe_wr_u16_start,
            coe_wr_u16_done,

            coe_wr_u32_start,
            coe_wr_u32_done,

            set_cia402_op_mode_start,
            set_cia402_op_mode_done,

            ///////////////////////////////////////////////////////////////

            axis_servo_on_start,
            axis_servo_on_done,

            axis_servo_off_start,
            axis_servo_off_done,

            group_servo_on_start,
            group_servo_on_done,

            group_servo_off_start,
            group_servo_off_done,

            axis_move_pos_def_start,
            axis_move_pos_def_done,

            axis_move_vel_def_start,
            axis_move_vel_def_done,

            set_conv_spd_start,
            set_conv_spd_done,

            group_move_pos_def_start,
            group_move_pos_def_done,

            group_wait_motion_done_start,
            group_wait_motion_done_done,

            group_conv_intercept_def_start,
            group_conv_intercept_def_done,

            group_conv_descend_def_start,
            group_conv_descend_def_done,

            group_conv_track_def_start,
            group_conv_track_def_done,

            group_conv_ascend_def_start,
            group_conv_ascend_def_done,

            get_group_bgn_pos_start,
            get_group_bgn_pos_done,

            //set_ecat_mode,
            

            all_options,
        ])
        .configure(rocket::Config {
            address: std::net::IpAddr::from([127, 0, 0, 1]),
            port: 5000,
            ..Default::default()
        })
        .launch()
        .await?;
    Ok(())
}
