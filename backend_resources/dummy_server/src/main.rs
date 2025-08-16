#[macro_use] extern crate rocket;

use std::sync::{Arc, Mutex};
use rocket::http::Header;
use rocket::{Request, Response};
use rocket::fairing::{Fairing, Info, Kind};

// use std::f64::consts::FRAC_PI_2;
// use std::time::Duration;
// use std::fs;
// use std::path::Path;
// use serde_yaml;

extern crate tools;
extern crate ethercat;

use motion::motn_cmd::*;
use ethercat::ecat_cmd::{Cia402OpModeData, CoeU16Data, CoeU32Data, CoeU8Data, EcatCmd, EcatCmdData, InterfacesData, NumSlvsEcatData};
use rocket::serde::{Serialize, Deserialize, json::Json};

mod controller;
mod motion;
mod vision;

use tools::realtime::cyclic_thread;
use tools::configuration::config::{convert_config, write_config_file, Config, UnitConvert, CONFIG};
//use motion::traj::types::CoordType;
// use configuration::config::{get_delta_config, WorldLimitsType};
// use constants::RAD_PER_DEG;
// use motion::constants::*;

//use debug::ecat_coe_esm::{_slave_coe_obj_test, _ecat_state_change_test, _read_pdo_maps};
//use network::ethercat::constants::REG_ADDR_AL_STAT;

/*
fn main() {
    std::env::set_var("RUST_BACKTRACE", "1");
    let config = Arc::new(RwLock::new(read_config("app_config.yml")));

    let mut arc = controller::ARC::new(config.clone());

    arc.init_network();

    //let slv_idx = 0;
    //println!("sm miss count at startup is: {:?}", ecat_master.coe_rd_u32(slv_idx, 0x1C32, 11));
    //ecat_master.print_al_status_code(slv_idx); // todo: routinely check al status code

    arc.req_op(); // request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    arc.init_axes(); // and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid

    //_ecat_state_change_test(&mut ecat_master, slv_idx);
    //_read_pdo_maps(&mut ecat_master, slv_idx);

    let num_slaves = arc.get_number_of_slaves();


    // todo: perhaps add api for placing an entire group into CSP mode, and call the conveyor seperately
    for slv_idx in 0..num_slaves {
        arc.set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP);
    }

    // let axs_vec_clone = axs_vec.clone();

    // let _ = std::thread::Builder::new().name("coe rd thread".to_string()).spawn(move|| {
    //     thrd_rt_pre_opt(std::thread::available_parallelism().unwrap().get() - 2);
    //     let mut data: [u8; 6] = [0; 6];
    //     loop {
    //         for axs_idx in 0..5 {
    //             std::thread::sleep(std::time::Duration::from_secs(10));
    //             ecat_master.rd_reg(slv_idx, REG_ADDR_AL_STAT, &mut data);
    //             print!("axs_idx: {:},  status word: {:},  al status code: 0x{:02x?},      ", axs_idx, axs_vec_clone.lock().unwrap()[axs_idx].sta_wrd, &data);
    //         }
    //         println!("");
    //         //ecat_master.coe_rd_u32(slv_idx, 0x1C32, 11);
    //         //_slave_coe_obj_test(&mut ecat_master, slv_idx, false);
    //     }
    // });
    
    //let axs_idx = 0; // axis index and slave index do not have to be equal, slaves may also include i.o
    //arc._axis_motion_debug(axs_idx);
    //std::process::exit(0);

    const WORLD_LIMIT_CLERANCE: f64 = 70.0;
    let group_config = &config.read().unwrap().groups[0];
    let delta_config = get_delta_config(group_config);

    let r_xy_max;
    let z_min;
    let z_max;
    let z_org = 605.6550879 + delta_config.platform_offset;

    let world_limits_type = group_config.world_limits_type.as_ref().unwrap();
    match world_limits_type {
        WorldLimitsType::CylindricalZ ( cylindrical_z ) => {
            r_xy_max = cylindrical_z.r_xy_max - WORLD_LIMIT_CLERANCE;
            z_min    = cylindrical_z.z_min    + WORLD_LIMIT_CLERANCE;
            z_max    = cylindrical_z.z_max    - WORLD_LIMIT_CLERANCE;
         },
    }

    // world positions
    let a = [ -r_xy_max,       0.0, z_min,  1.5];
    let b = [       0.0, -r_xy_max, z_max, -1.5];
    let c = [  r_xy_max,       0.0, z_min,  1.5];
    let d = [       0.0,  r_xy_max, z_max, -1.5];
    let e = [       0.0,       0.0, z_org,  0.0];
    let mut drop_off = e;

    // joint positions
    const ZERO_TOOL_JOINT_POS_DEG: f64 = 5.50547044;
    const ZERO_TOOL_JOINT_POS_RAD: f64 = ZERO_TOOL_JOINT_POS_DEG*RAD_PER_DEG;
    let g  = [ 0.0, 0.2, 0.2, -0.4];
    let h  = [ 0.2, 0.0, 0.2,  0.0];
    let i  = [ 0.2, 0.2, 0.0,  0.4];
    let j  = [ 0.0, 0.2, 0.2, -0.4];
    let _z = [ZERO_TOOL_JOINT_POS_RAD, ZERO_TOOL_JOINT_POS_RAD, ZERO_TOOL_JOINT_POS_RAD, 0.0];

    let grp_idx = 0;
    let cnv_idx = 0;
    let prt_idx = 0;

    let prcn = 50; // vel, acc, dec, and jrk traj profile limits as a % of their max value

    // let axs_idx = 0;
    // arc.axis_servo_on(axs_idx);
    // arc.axis_move_pos(axs_idx, ZERO_TOOL_JOINT_POS_RAD, prcn);
    // arc.axis_wait_motion_done(axs_idx);
    // loop {}

    let conv_axs_idx = 4;

    arc.group_servo_on(grp_idx);
    arc.axis_servo_on(conv_axs_idx);
    std::thread::sleep(Duration::from_secs(1)); // wait for servo on and brake release relays

    // start conveyor motion
    arc.axis_move_vel(conv_axs_idx, 5.0, prcn);
    
    // let axs_idx = 0;
    // loop {
    //     arc.axis_move_pos(axs_idx, 0.0, prcn);
    //     arc.axis_move_pos(axs_idx, 1.0, prcn);
    //     arc.axis_move_pos(axs_idx, 0.0, prcn);
    //     arc.axis_move_pos(axs_idx, 1.0, prcn);
    //     arc.axis_wait_motion_done(axs_idx);
    //     std::thread::sleep(Duration::from_secs(1));
    //     arc.init_axes();
    // }

    const NUM_ROBOTS: usize = 1;
    loop {
        for grp_idx in 0..NUM_ROBOTS {
            //arc.group_set_payload(grp_idx, None);
            arc.group_move_pos(grp_idx, &a, CoordType::World, prcn);
            arc.group_move_pos(grp_idx, &g, CoordType::Joint, prcn);
            arc.group_move_pos(grp_idx, &b, CoordType::World, prcn);
            arc.group_move_pos(grp_idx, &h, CoordType::Joint, prcn);
            //motn_master.group_set_payload(grp_idx, Some(prt_idx));
            arc.group_move_pos(grp_idx, &c, CoordType::World, prcn);
            arc.group_move_pos(grp_idx, &i, CoordType::Joint, prcn);
            arc.group_move_pos(grp_idx, &d, CoordType::World, prcn);
            arc.group_move_pos(grp_idx, &j, CoordType::Joint, prcn);
            //motn_master.group_set_payload(grp_idx, None);
            arc.group_move_pos(grp_idx, &g, CoordType::Joint, prcn);
            arc.group_move_pos(grp_idx, &c, CoordType::World, prcn);
            arc.group_move_pos(grp_idx, &b, CoordType::World, prcn);
            arc.group_wait_motion_done(grp_idx);
            arc.group_move_pos(grp_idx, &a, CoordType::World, prcn);
            //motn_master.group_set_payload(grp_idx, Some(prt_idx));
            arc.group_move_pos(grp_idx, &g, CoordType::Joint, prcn);
        }

        for grp_idx in 0..NUM_ROBOTS {
            // the api below automatically rotates the end effector by half the amount the part needs to rotate by in the negative direction in order to reach the final drop_rz angle
            if arc.group_conv_intercept(grp_idx, cnv_idx, prt_idx, "A".to_string(), FRAC_PI_2, prcn) {
                arc.group_conv_descend (grp_idx, cnv_idx, prcn);
                arc.group_conv_track   (grp_idx, cnv_idx, prcn);
                arc.group_conv_ascend  (grp_idx, cnv_idx, prcn);
            }

            // after a pickup or intercept conveyor move, we flip the sign of the rz value, to finish the placement
            drop_off[3] = -arc.get_group_bgn_pos(grp_idx, CoordType::World)[3];
            arc.group_move_pos(grp_idx, &drop_off, CoordType::World, prcn);

            arc.group_move_pos(grp_idx, &e, CoordType::World, prcn);
            arc.group_wait_motion_done(grp_idx);
            std::thread::sleep(Duration::from_secs(1)); // when running actual mechanism, give ourselves a chance to shutdown the system while it isn't moving
        }
        // end motion at home pos (i.e point 'e') so during simulation starting from zero makes a full repeating animation
    }

    //_handle.join().expect("cyclic thread handle join failed");
}
*/

//////////////////////////////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////////////////////////////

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
    env!("CARGO_PKG_VERSION")
}

// Note about config units:
// everthing customer facing is in degrees, such as config file and external api
// everything internal is in radians, such as the CONFIG struct and internal api
#[get("/get_config")]
fn get_config() -> Json<Config> {
    println!("get config called");
    let mut config = CONFIG.read().unwrap().clone();
    convert_config(&mut config, UnitConvert::ToUser);
    Json(config)
}

#[post("/set_config", format = "json", data = "<request>")]
fn set_config(mut request: Json<Config>) -> &'static str {
    println!("set config called");
    convert_config(&mut request.0, UnitConvert::FromUser);
    CONFIG.write().unwrap().clone_from(&request.0);
    write_config_file(CONFIG.read().unwrap().clone());
    "set config"
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/init_network")]
fn init_network_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::InitNetwork { data: EcatCmdData::default() });
}

#[get("/init_network")]
fn init_network_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<EcatCmdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::InitNetwork { data } => { return Json(data); },
            _ => { panic!("ecat init network: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(EcatCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/init_axes")]
fn init_axes_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::InitAxes { data: MotnCmdData::default() });
}

#[get("/init_axes")]
fn init_axes_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<MotnCmdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::InitAxes { data } => { return Json(data); },
            _ => { panic!("motn init axes: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(MotnCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/req_preop")]
fn req_preop_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::ReqPreOp { data: EcatCmdData::default() });
}

#[get("/req_preop")]
fn req_preop_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<EcatCmdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::ReqPreOp { data } => { return Json(data); },
            _ => { panic!("ecat req preop: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(EcatCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/req_op")]
fn req_op_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::ReqOp { data: EcatCmdData::default() });
}

#[get("/req_op")]
fn req_op_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<EcatCmdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::ReqOp { data } => { return Json(data); },
            _ => { panic!("ecat req op: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(EcatCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_number_of_slaves")]
fn get_number_of_slaves_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::GetNumSlvs { data: NumSlvsEcatData::default() });
}

#[get("/get_number_of_slaves")]
fn get_number_of_slaves_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<NumSlvsEcatData> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::GetNumSlvs { data } => { return Json(data); },
            _ => { panic!("ecat get num slaves: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(NumSlvsEcatData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_interfaces")]
fn get_interfaces_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) {

    let _ = arc.lock().unwrap().tx_arc_to_ecat.send(EcatCmd::GetIntrf { data: InterfacesData::default() });
}

#[get("/get_interfaces")]
fn get_interfaces_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<InterfacesData> {

    let rslt = arc.lock().unwrap().rx_arc_from_ecat.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            EcatCmd::GetIntrf { data } => { return Json(data); },
            _ => { panic!("ecat get interfaces: unexpected response received on ethercat channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(InterfacesData::default())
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

#[post("/axis_move_pos", format = "json", data = "<request>")]
fn axis_move_pos_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisMovePosData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMovePos { data: request.0} );
}

#[get("/axis_move_pos")]
fn axis_move_pos_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisMovePosData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMovePos { data } => { return Json(data); },
            _ => { panic!("motn axis move pos: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisMovePosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_vel", format = "json", data = "<request>")]
fn axis_move_vel_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisMoveVelData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMoveVel { data: request.0} );
}

#[get("/axis_move_vel")]
fn axis_move_vel_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisMoveVelData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMoveVel { data } => { return Json(data); },
            _ => { panic!("motn axis move vel: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisMoveVelData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_rel", format = "json", data = "<request>")]
fn axis_move_rel_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisMoveRelData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMoveRel { data: request.0} );
}

#[get("/axis_move_rel")]
fn axis_move_rel_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisMoveRelData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMoveRel { data } => { return Json(data); },
            _ => { panic!("motn axis move rel: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisMoveRelData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_home", format = "json", data = "<request>")]
fn axis_move_home_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMoveHome { data: request.0} );
}

#[get("/axis_move_home")]
fn axis_move_home_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMoveHome { data } => { return Json(data); },
            _ => { panic!("motn axis move home: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_get_curr_pos", format = "json", data = "<request>")]
fn axis_get_curr_pos_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisCurrPosData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisGetCurrPos { data: request.0 } );
}

#[get("/axis_get_curr_pos")]
fn axis_get_curr_pos_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisCurrPosData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisGetCurrPos { data } => { return Json(data); },
            _ => { panic!("motn axis get curr pos: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisCurrPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_write_dig_out", format = "json", data = "<request>")]
fn axis_write_dig_out_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisDigData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisWriteDigOut{ data: request.0 } );
}

#[get("/axis_write_dig_out")]
fn axis_write_dig_out_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisDigData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisWriteDigOut { data } => { return Json(data); },
            _ => { panic!("motn axis write dig out: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisDigData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_read_dig_in", format = "json", data = "<request>")]
fn axis_read_dig_in_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisDigData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisReadDigIn{ data: request.0 } );
}

#[get("/axis_read_dig_in")]
fn axis_read_dig_in_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisDigData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisReadDigIn { data } => { return Json(data); },
            _ => { panic!("motn axis read dig in: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisDigData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_motion_done", format = "json", data = "<request>")]
fn axis_motion_done_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisBoolData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisMotionDone { data: request.0 } );
}

#[get("/axis_motion_done")]
fn axis_motion_done_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisBoolData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisMotionDone { data } => { return Json(data); },
            _ => { panic!("motn axis motion done: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_quick_stop", format = "json", data = "<request>")]
fn axis_quick_stop_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisQuickStop { data: request.0 } );
}

#[get("/axis_quick_stop")]
fn axis_quick_stop_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisQuickStop { data } => { return Json(data); },
            _ => { panic!("motn axis quick stop: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_get_alarms", format = "json", data = "<request>")]
fn axis_get_alarms_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisAlarmsData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisGetAlarms { data: request.0 } );
}

#[get("/axis_get_alarms")]
fn axis_get_alarms_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisAlarmsData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisGetAlarms { data } => { return Json(data); },
            _ => { panic!("motn axis get alarms: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisAlarmsData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_clear_alarms", format = "json", data = "<request>")]
fn axis_clear_alarms_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisClearAlarms { data: request.0 } );
}

#[get("/axis_clear_alarms")]
fn axis_clear_alarms_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisClearAlarms { data } => { return Json(data); },
            _ => { panic!("motn axis clear alarms: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_zero", format = "json", data = "<request>")]
fn axis_zero_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisZero { data: request.0 } );
}

#[get("/axis_zero")]
fn axis_zero_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisZero { data } => { return Json(data); },
            _ => { panic!("motn axis zero: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_sleep", format = "json", data = "<request>")]
fn axis_sleep_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisSleepData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisSleep { data: request.0 } );
}

#[get("/axis_sleep")]
fn axis_sleep_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisSleepData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisSleep { data } => { return Json(data); },
            _ => { panic!("motn axis sleep: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisSleepData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_set_spd_prcn", format = "json", data = "<request>")]
fn axis_set_spd_prcn_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisSpdPrcnData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisSetSpdPrcn { data: request.0 } );
}

#[get("/axis_set_spd_prcn")]
fn axis_set_spd_prcn_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisSpdPrcnData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisSetSpdPrcn { data } => { return Json(data); },
            _ => { panic!("motn axis set spd prcn: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_get_spd_prcn", format = "json", data = "<request>")]
fn axis_get_spd_prcn_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<AxisSpdPrcnData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::AxisGetSpdPrcn { data: request.0 } );
}

#[get("/axis_get_spd_prcn")]
fn axis_get_spd_prcn_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<AxisSpdPrcnData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::AxisGetSpdPrcn { data } => { return Json(data); },
            _ => { panic!("motn axis get spd prcn: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(AxisSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/conv_set_spd", format = "json", data = "<request>")]
fn conv_set_spd_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<ConvSpdData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::ConvSetSpd { data: request.0 } );
}

#[get("/conv_set_spd")]
fn conv_set_spd_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<ConvSpdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::ConvSetSpd { data } => { return Json(data); },
            _ => { panic!("motn conv set spd: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(ConvSpdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_set_empty", format = "json", data = "<request>")]
fn cont_set_empty_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<ContData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::ContSetEmpty { data: request.0 } );
}

#[get("/cont_set_empty")]
fn cont_set_empty_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<ContData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::ContSetEmpty { data } => { return Json(data); },
            _ => { panic!("motn cont set empty: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(ContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_set_full", format = "json", data = "<request>")]
fn cont_set_full_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<ContPartData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::ContSetFull { data: request.0 } );
}

#[get("/cont_set_full")]
fn cont_set_full_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<ContPartData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::ContSetFull { data } => { return Json(data); },
            _ => { panic!("motn cont set full: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(ContPartData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_not_empty", format = "json", data = "<request>")]
fn cont_not_empty_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<ContBoolData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::ContNotEmpty { data: request.0 } );
}

#[get("/cont_not_empty")]
fn cont_not_empty_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<ContBoolData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::ContNotEmpty { data } => { return Json(data); },
            _ => { panic!("motn cont not empty: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(ContBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_not_full", format = "json", data = "<request>")]
fn cont_not_full_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<ContPartBoolData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::ContNotFull { data: request.0 } );
}

#[get("/cont_not_full")]
fn cont_not_full_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<ContPartBoolData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::ContNotFull { data } => { return Json(data); },
            _ => { panic!("motn cont not full: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(ContPartBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/clear_alarms", format = "json", data = "<request>")]
fn clear_alarms_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<MotnCmdData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::ClearAlarms { data: request.0 } );
}

#[get("/clear_alarms")]
fn clear_alarms_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<MotnCmdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::ClearAlarms { data } => { return Json(data); },
            _ => { panic!("motn clear alarms: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(MotnCmdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/emergency_stop", format = "json", data = "<request>")]
fn emergency_stop_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<MotnCmdData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::EmergencyStop { data: request.0 } );
}

#[get("/emergency_stop")]
fn emergency_stop_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<MotnCmdData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::EmergencyStop { data } => { return Json(data); },
            _ => { panic!("motn emergency stop: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(MotnCmdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_pos", format = "json", data = "<request>")]
fn group_move_pos_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupMovePosData>) {
    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupMovePos { data: request.0 } );
}

#[get("/group_move_pos")]
fn group_move_pos_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupMovePosData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupMovePos { data } => { return Json(data); },
            _ => { panic!("motn group move pos: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupMovePosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_rel", format = "json", data = "<request>")]
fn group_move_rel_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupMoveRelData>) {
    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupMoveRel { data: request.0 } );
}

#[get("/group_move_rel")]
fn group_move_rel_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupMoveRelData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupMoveRel { data } => { return Json(data); },
            _ => { panic!("motn group move rel: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupMoveRelData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_home", format = "json", data = "<request>")]
fn group_move_home_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {
    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupMoveHome { data: request.0 } );
}

#[get("/group_move_home")]
fn group_move_home_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupMoveHome { data } => { return Json(data); },
            _ => { panic!("motn group move home: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_write_dig_out", format = "json", data = "<request>")]
fn group_write_dig_out_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupDigData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupWriteDigOut{ data: request.0 } );
}

#[get("/group_write_dig_out")]
fn group_write_dig_out_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupDigData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupWriteDigOut { data } => { return Json(data); },
            _ => { panic!("motn group write dig out: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupDigData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_motion_done", format = "json", data = "<request>")]
fn group_motion_done_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupBoolData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupMotionDone { data: request.0 } );
}

#[get("/group_motion_done")]
fn group_motion_done_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupBoolData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupMotionDone { data } => { return Json(data); },
            _ => { panic!("motn group motion done: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_end_eff_engage", format = "json", data = "<request>")]
fn group_end_eff_engage_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupEndEffEngage { data: request.0 } );
}

#[get("/group_end_eff_engage")]
fn group_end_eff_engage_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupEndEffEngage { data } => { return Json(data); },
            _ => { panic!("motn group end eff engage: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_end_eff_eject", format = "json", data = "<request>")]
fn group_end_eff_eject_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupEndEffEject { data: request.0 } );
}

#[get("/group_end_eff_eject")]
fn group_end_eff_eject_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupEndEffEject { data } => { return Json(data); },
            _ => { panic!("motn group end eff eject: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_end_eff_clear", format = "json", data = "<request>")]
fn group_end_eff_clear_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupEndEffClear { data: request.0 } );
}

#[get("/group_end_eff_clear")]
fn group_end_eff_clear_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupEndEffClear { data } => { return Json(data); },
            _ => { panic!("motn group end eff clear: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_intercept_pickup", format = "json", data = "<request>")]
fn group_conv_intercept_pickup_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvPickupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvInterceptPickup { data: request.0 } );
}

#[get("/group_conv_intercept_pickup")]
fn group_conv_intercept_pickup_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvPickupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvInterceptPickup { data } => { return Json(data); },
            _ => { panic!("motn group conv intercept pickup: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_intercept_dropoff", format = "json", data = "<request>")]
fn group_conv_intercept_dropoff_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvDropoffData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvInterceptDropoff { data: request.0 } );
}

#[get("/group_conv_intercept_dropoff")]
fn group_conv_intercept_dropoff_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvDropoffData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvInterceptDropoff { data } => { return Json(data); },
            _ => { panic!("motn group conv intercept dropoff: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_descend", format = "json", data = "<request>")]
fn group_conv_descend_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvDescend { data: request.0 } );
}

#[get("/group_conv_descend")]
fn group_conv_descend_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvDescend { data } => { return Json(data); },
            _ => { panic!("motn group conv descend: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_track_pickup", format = "json", data = "<request>")]
fn group_conv_track_pickup_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvTrackPickup { data: request.0 } );
}

#[get("/group_conv_track_pickup")]
fn group_conv_track_pickup_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvTrackPickup { data } => { return Json(data); },
            _ => { panic!("motn group conv track pickup: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_track_dropoff", format = "json", data = "<request>")]
fn group_conv_track_dropoff_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvTrackDropoff { data: request.0 } );
}

#[get("/group_conv_track_dropoff")]
fn group_conv_track_dropoff_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvTrackDropoff { data } => { return Json(data); },
            _ => { panic!("motn group conv track dropoff: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_ascend", format = "json", data = "<request>")]
fn group_conv_ascend_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvAscend { data: request.0 } );
}

#[get("/group_conv_ascend")]
fn group_conv_ascend_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvAscend { data } => { return Json(data); },
            _ => { panic!("motn group conv ascend: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_pickup", format = "json", data = "<request>")]
fn group_conv_pickup_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvPickupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvPickup { data: request.0 } );
}

#[get("/group_conv_pickup")]
fn group_conv_pickup_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvPickupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvPickup { data } => { return Json(data); },
            _ => { panic!("motn group conv pickup: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_dropoff", format = "json", data = "<request>")]
fn group_conv_dropoff_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupConvDropoffData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupConvDropoff { data: request.0 } );
}

#[get("/group_conv_dropoff")]
fn group_conv_dropoff_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupConvDropoffData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupConvDropoff { data } => { return Json(data); },
            _ => { panic!("motn group conv dropoff: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupConvDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_intercept_dropoff", format = "json", data = "<request>")]
fn group_cont_intercept_dropoff_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContDropoffData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContInterceptDropoff { data: request.0 } );
}

#[get("/group_cont_intercept_dropoff")]
fn group_cont_intercept_dropoff_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContDropoffData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContInterceptDropoff { data } => { return Json(data); },
            _ => { panic!("motn group cont intercept dropoff: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_intercept_pickup", format = "json", data = "<request>")]
fn group_cont_intercept_pickup_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContPickupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContInterceptPickup { data: request.0 } );
}

#[get("/group_cont_intercept_pickup")]
fn group_cont_intercept_pickup_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContPickupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContInterceptPickup { data } => { return Json(data); },
            _ => { panic!("motn group cont intercept pickup: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_intercept_pickup_idx", format = "json", data = "<request>")]
fn group_cont_intercept_pickup_idx_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContPickupIdxData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContInterceptPickupIdx { data: request.0 } );
}

#[get("/group_cont_intercept_pickup_idx")]
fn group_cont_intercept_pickup_idx_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContPickupIdxData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContInterceptPickupIdx { data } => { return Json(data); },
            _ => { panic!("motn group cont intercept pickup idx: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContPickupIdxData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_descend", format = "json", data = "<request>")]
fn group_cont_descend_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContDescend { data: request.0 } );
}

#[get("/group_cont_descend")]
fn group_cont_descend_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContDescend { data } => { return Json(data); },
            _ => { panic!("motn group cont descend: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_track_dropoff", format = "json", data = "<request>")]
fn group_cont_track_dropoff_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContTrackDropoff { data: request.0 } );
}

#[get("/group_cont_track_dropoff")]
fn group_cont_track_dropoff_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContTrackDropoff { data } => { return Json(data); },
            _ => { panic!("motn group cont track dropoff: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_track_pickup", format = "json", data = "<request>")]
fn group_cont_track_pickup_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContTrackPickup { data: request.0 } );
}

#[get("/group_cont_track_pickup")]
fn group_cont_track_pickup_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContTrackPickup { data } => { return Json(data); },
            _ => { panic!("motn group cont track pickup: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_ascend", format = "json", data = "<request>")]
fn group_cont_ascend_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContAscend { data: request.0 } );
}

#[get("/group_cont_ascend")]
fn group_cont_ascend_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContAscend { data } => { return Json(data); },
            _ => { panic!("motn group cont ascend: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_dropoff", format = "json", data = "<request>")]
fn group_cont_dropoff_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContDropoffData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContDropoff { data: request.0 } );
}

#[get("/group_cont_dropoff")]
fn group_cont_dropoff_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContDropoffData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContDropoff { data } => { return Json(data); },
            _ => { panic!("motn group cont dropoff: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_pickup", format = "json", data = "<request>")]
fn group_cont_pickup_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContPickupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContPickup { data: request.0 } );
}

#[get("/group_cont_pickup")]
fn group_cont_pickup_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContPickupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContPickup { data } => { return Json(data); },
            _ => { panic!("motn group cont pickup: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_pickup_idx", format = "json", data = "<request>")]
fn group_cont_pickup_idx_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupContPickupIdxData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupContPickupIdx { data: request.0 } );
}

#[get("/group_cont_pickup_idx")]
fn group_cont_pickup_idx_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupContPickupIdxData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();

    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupContPickupIdx { data } => { return Json(data); },
            _ => { panic!("motn group cont pickup idx: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupContPickupIdxData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_bgn_pos", format = "json", data = "<request>")]
fn group_get_bgn_pos_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupBgnPosData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupGetBgnPos { data: request.0 } );
}

#[get("/group_get_bgn_pos")]
fn group_get_bgn_pos_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupBgnPosData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupGetBgnPos { data } => { return Json(data); },
            _ => { panic!("motn group get bgn pos: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupBgnPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_curr_pos", format = "json", data = "<request>")]
fn group_get_curr_pos_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupCurrPosData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupGetCurrPos { data: request.0 } );
}

#[get("/group_get_curr_pos")]
fn group_get_curr_pos_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupCurrPosData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupGetCurrPos { data } => { return Json(data); },
            _ => { panic!("motn group get curr pos: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupCurrPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_quick_stop", format = "json", data = "<request>")]
fn group_quick_stop_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupQuickStop { data: request.0 } );
}

#[get("/group_quick_stop")]
fn group_quick_stop_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupQuickStop { data } => { return Json(data); },
            _ => { panic!("motn group quick stop: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_alarms", format = "json", data = "<request>")]
fn group_get_alarms_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupAlarmsData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupGetAlarms { data: request.0 } );
}

#[get("/group_get_alarms")]
fn group_get_alarms_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupAlarmsData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupGetAlarms { data } => { return Json(data); },
            _ => { panic!("motn group get alarms: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupAlarmsData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_clear_alarms", format = "json", data = "<request>")]
fn group_clear_alarms_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupClearAlarms { data: request.0 } );
}

#[get("/group_clear_alarms")]
fn group_clear_alarms_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupClearAlarms { data } => { return Json(data); },
            _ => { panic!("motn group clear alarms: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_zero", format = "json", data = "<request>")]
fn group_zero_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupZero { data: request.0 } );
}

#[get("/group_zero")]
fn group_zero_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupZero { data } => { return Json(data); },
            _ => { panic!("motn group zero: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_sleep", format = "json", data = "<request>")]
fn group_sleep_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupSleepData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupSleep { data: request.0 } );
}

#[get("/group_sleep")]
fn group_sleep_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupSleepData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupSleep { data } => { return Json(data); },
            _ => { panic!("motn group sleep: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupSleepData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_set_spd_prcn", format = "json", data = "<request>")]
fn group_set_spd_prcn_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupSpdPrcnData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupSetSpdPrcn { data: request.0 } );
}

#[get("/group_set_spd_prcn")]
fn group_set_spd_prcn_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupSpdPrcnData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupSetSpdPrcn { data } => { return Json(data); },
            _ => { panic!("motn group set spd prcn: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_spd_prcn", format = "json", data = "<request>")]
fn group_get_spd_prcn_start(arc: &rocket::State<Arc<Mutex<controller::ARC>>>, request: Json<GroupSpdPrcnData>) {

    let _ = arc.lock().unwrap().tx_arc_to_motn.send(MotnCmd::GroupGetSpdPrcn { data: request.0 } );
}

#[get("/group_get_spd_prcn")]
fn group_get_spd_prcn_done(arc: &rocket::State<Arc<Mutex<controller::ARC>>>) -> Json<GroupSpdPrcnData> {

    let rslt = arc.lock().unwrap().rx_arc_from_motn.try_recv();
    
    if rslt.is_ok() {
        match rslt.unwrap() {
            MotnCmd::GroupGetSpdPrcn { data } => { return Json(data); },
            _ => { panic!("motn group get spd prcn: unexpected response received on motion channel, are multiple requests being sent withiout waiting for the responses in between?"); }
        };
    }

    Json(GroupSpdPrcnData::default())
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

    async fn on_response<'r>(&self, _request: &'r Request<'_>, response: &mut Response<'r>) {

        response.set_header(Header::new("Access-Control-Allow-Origin", "*"));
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

fn get_server_ip() -> std::net::IpAddr {
    std::net::IpAddr::from(CONFIG.read().unwrap().server.ip)
}

fn get_server_port() -> u16 {
    CONFIG.read().unwrap().server.port
}

#[rocket::main]
async fn main() -> Result<(), rocket::Error> {
    println!("Launching ARC server software release version: {:}", get_sw_release_version());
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

            get_interfaces_start,
            get_interfaces_done,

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

            axis_move_pos_start,
            axis_move_pos_done,

            axis_move_vel_start,
            axis_move_vel_done,

            axis_move_rel_start,
            axis_move_rel_done,

            axis_move_home_start,
            axis_move_home_done,

            axis_get_curr_pos_start,
            axis_get_curr_pos_done,

            axis_write_dig_out_start,
            axis_write_dig_out_done,

            axis_read_dig_in_start,
            axis_read_dig_in_done,

            axis_motion_done_start,
            axis_motion_done_done,

            axis_quick_stop_start,
            axis_quick_stop_done,

            axis_get_alarms_start,
            axis_get_alarms_done,

            axis_clear_alarms_start,
            axis_clear_alarms_done,

            axis_zero_start,
            axis_zero_done,

            axis_sleep_start,
            axis_sleep_done,

            axis_set_spd_prcn_start,
            axis_set_spd_prcn_done,

            axis_get_spd_prcn_start,
            axis_get_spd_prcn_done,

            ///////////////////////////////////////////////////////////////

            conv_set_spd_start,
            conv_set_spd_done,

            cont_set_empty_start,
            cont_set_empty_done,

            cont_set_full_start,
            cont_set_full_done,

            cont_not_empty_start,
            cont_not_empty_done,

            cont_not_full_start,
            cont_not_full_done,

            clear_alarms_start,
            clear_alarms_done,
            
            emergency_stop_start,
            emergency_stop_done,

            ///////////////////////////////////////////////////////////////

            group_servo_on_start,
            group_servo_on_done,

            group_servo_off_start,
            group_servo_off_done,

            group_move_pos_start,
            group_move_pos_done,

            group_move_rel_start,
            group_move_rel_done,

            group_move_home_start,
            group_move_home_done,

            group_write_dig_out_start,
            group_write_dig_out_done,

            group_motion_done_start,
            group_motion_done_done,

            ///////////////////////////////////////////////////////////////

            group_end_eff_engage_start,
            group_end_eff_engage_done,

            group_end_eff_eject_start,
            group_end_eff_eject_done,

            group_end_eff_clear_start,
            group_end_eff_clear_done,

            ///////////////////////////////////////////////////////////////

            group_conv_intercept_pickup_start,
            group_conv_intercept_pickup_done,

            group_conv_intercept_dropoff_start,
            group_conv_intercept_dropoff_done,

            group_conv_descend_start,
            group_conv_descend_done,

            group_conv_track_pickup_start,
            group_conv_track_pickup_done,

            group_conv_track_dropoff_start,
            group_conv_track_dropoff_done,

            group_conv_ascend_start,
            group_conv_ascend_done,

            group_conv_pickup_start,
            group_conv_pickup_done,

            group_conv_dropoff_start,
            group_conv_dropoff_done,

            ///////////////////////////////////////////////////////////////

            group_cont_intercept_dropoff_start,
            group_cont_intercept_dropoff_done,

            group_cont_intercept_pickup_start,
            group_cont_intercept_pickup_done,

            group_cont_intercept_pickup_idx_start,
            group_cont_intercept_pickup_idx_done,

            group_cont_descend_start,
            group_cont_descend_done,

            group_cont_track_dropoff_start,
            group_cont_track_dropoff_done,

            group_cont_track_pickup_start,
            group_cont_track_pickup_done,

            group_cont_ascend_start,
            group_cont_ascend_done,

            group_cont_dropoff_start,
            group_cont_dropoff_done,

            group_cont_pickup_start,
            group_cont_pickup_done,

            group_cont_pickup_idx_start,
            group_cont_pickup_idx_done,

            ///////////////////////////////////////////////////////////////

            group_get_bgn_pos_start,
            group_get_bgn_pos_done,

            group_get_curr_pos_start,
            group_get_curr_pos_done,

            group_quick_stop_start,
            group_quick_stop_done,

            group_get_alarms_start,
            group_get_alarms_done,

            group_clear_alarms_start,
            group_clear_alarms_done,

            group_zero_start,
            group_zero_done,

            group_sleep_start,
            group_sleep_done,

            group_set_spd_prcn_start,
            group_set_spd_prcn_done,

            group_get_spd_prcn_start,
            group_get_spd_prcn_done,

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
