use std::sync::{Arc, RwLock, Mutex};
use std::time::Duration;

mod configuration;
mod debug;
mod motion;
mod network;
mod realtime;
mod utilities;
mod vision;
mod constants;

use configuration::config::get_config;
use motion::constants::*;
use motion::traj::types::CoordType;
use network::ethercat::ecat_master::EcatMaster;
use network::ethercat::ecat_cmd_rsp::EcatAsyncCmdRsp;
use network::ethercat::frame::Frame;
use realtime::cyclic_thread;
use tokio::sync;

fn main() {
    let config = Arc::new(RwLock::new(get_config("app_config.yml")));

    // example writing the config to an output file
    // let config_copy = get_config("app_config.yml");
    // let writer = std::fs::File::create("app_config_out.yml").unwrap();
    // serde_yaml::to_writer(writer, &config_copy).expect("config serialization failed");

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
    
    ecat_master.init_network();              // finds all slaves on the network, and places them in preop mode
    motn_master.init_axes(&mut ecat_master); // if axes are initialzed after the network initialize api above,
                                             // the axes will be connected to their corresponding network_idx
                                             // slaves on the network according to the config

                                             // if axes are initlized while the network is not initilized, all axes will be virtual

    /////////////////////////////////////////////////////////////////////////////////////////////////////
    ///////////////// code above here is intialization, code below are api calls ////////////////////////
    /////////////////////////////////////////////////////////////////////////////////////////////////////
    let slv_idx = 0;

    ecat_master.req_op();                 // put entire network in op mode, you can't put a single slave into op mode
    ecat_master.slave_req_preop(slv_idx); // put one slave in preop mode, this will break op mode for all other slave
    ecat_master.req_op();                 // put entire network back in op mode

    let index = 0x1C32;
    let sub_idx = 11;
    let val = ecat_master.coe_rd_u32(slv_idx, index, sub_idx); // read 32 bit coe object

    let num_slaves = ecat_master.get_number_of_slaves();
    // put all slave in position mode, note that position mode is used even if slave is commanded with velocity motion such as the conveyor
    for slv_idx in 0..num_slaves {
        ecat_master.set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP);
    }

    // world pos: [x, y, z, rz] with units: [mm, mm, mm, rad]
    let a = [ -100.0, 200.0, 700.0,  1.5];

    // joint pos: [rad, rad, rad, rad]
    let g  = [ 0.0, 0.2, 0.2, -0.4];

    let grp_idx = 0;
    let cnv_idx = 0;
    let prt_idx = 0;

    let prcn = 50; // vel, acc, dec, and jrk traj profile limits as a % of their max value

    let conv_axs_idx = 4;
    motn_master.group_servo_on(grp_idx);
    motn_master.axis_servo_on(conv_axs_idx);
    std::thread::sleep(Duration::from_secs(1)); // wait for servo on and brake release relays

    // test single axis motion
    motn_master._axis_move_pos_def(conv_axs_idx, 0.0, prcn); // single axis pos move
    motn_master._axis_wait_motion_done(conv_axs_idx);
    motn_master._axis_move_vel_def(conv_axs_idx, 5.0, prcn); // single axis vel move

    // cylic group motion
    loop {
        motn_master.group_move_pos_def(grp_idx, &a, CoordType::World, prcn); // group pos move in world coord
        motn_master.group_move_pos_def(grp_idx, &g, CoordType::Joint, prcn); // group pos move in joint coord
        motn_master.group_pickup_conv_def(grp_idx, cnv_idx, prt_idx, Some("B"), prcn); // pickup from the conveyor an object with properties as prt_idx, and with text on it as "B"
        motn_master.group_wait_motion_done(grp_idx); // need to wait for motion to be done before queing additional motion as above, otherwise que will keep growing!
    }
}
