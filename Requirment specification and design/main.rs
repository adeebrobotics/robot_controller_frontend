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

use configuration::config::{get_config, WorldLimitsType};
use constants::RAD_PER_DEG;
use motion::constants::*;
use motion::traj::types::CoordType;
use network::ethercat::ecat_master::EcatMaster;
use network::ethercat::ecat_cmd_rsp::EcatAsyncCmdRsp;
use network::ethercat::coe_object::_CoeObject;
use network::ethercat::frame::Frame;
use realtime::cyclic_thread::{self, thrd_rt_pre_opt};
use tokio::sync;
//use debug::ecat_coe_esm::{_slave_coe_obj_test, _ecat_state_change_test, _read_pdo_maps};

use network::ethercat::constants::REG_ADDR_AL_STAT;

fn main() {
    std::env::set_var("RUST_BACKTRACE", "1");
    let config = Arc::new(RwLock::new(get_config("app_config.yml")));

    // let config_copy = get_config("app_config.yml");
    // let writer = std::fs::File::create("app_config_out.yml").unwrap();
    // serde_yaml::to_writer(writer, &config_copy).expect("config serialization failed");

    let (tx_master_to_frame, rx_frame_from_master): (
        sync::broadcast::Sender<EcatAsyncCmdRsp>, // mpsc::Sender<EcatAsyncCmdRsp>, //
        sync::broadcast::Receiver<EcatAsyncCmdRsp>, // mpsc::Receiver<EcatAsyncCmdRsp>, //
    ) = sync::broadcast::channel(5); // mpsc::channel(); //

    let (tx_frame_to_master, rx_master_from_frame): (
        sync::broadcast::Sender<EcatAsyncCmdRsp>, // mpsc::Sender<EcatAsyncCmdRsp>, //
        sync::broadcast::Receiver<EcatAsyncCmdRsp>, // mpsc::Receiver<EcatAsyncCmdRsp>, //
    ) = sync::broadcast::channel(5); // mpsc::channel(); //

    let (tx_cyclic_to_group, rx_group_from_cyclic): (
        sync::broadcast::Sender<std::time::Instant>, // kanal::Sender<std::time::Instant>,// 
        sync::broadcast::Receiver<std::time::Instant>, // kanal::Receiver<std::time::Instant>, //
    ) = sync::broadcast::channel(5); // kanal::bounded(5);// 

    let (tx_group_to_cyclic, rx_cyclic_from_group): (
        sync::broadcast::Sender<std::time::Instant>, //kanal::Sender<std::time::Instant>,// 
        sync::broadcast::Receiver<std::time::Instant>, //kanal::Receiver<std::time::Instant>, //
    ) = sync::broadcast::channel(5); //kanal::bounded(5);// 

    let slv_vec = Arc::new(RwLock::new(Vec::new()));
    let axs_vec = Arc::new(Mutex::new(Vec::new()));
    
    let frame = Frame::new(config.clone(), slv_vec.clone(), rx_frame_from_master, tx_frame_to_master);

    let mut motn_master = motion::motn_master::MotnMaster::new(config.clone(), axs_vec.clone());
    let grp_len = motn_master.init_grps(rx_group_from_cyclic, tx_group_to_cyclic);

    let _handle = cyclic_thread::launch(config.clone(), frame, axs_vec.clone(), tx_cyclic_to_group, rx_cyclic_from_group, grp_len);

    let mut ecat_master = EcatMaster::new(config.clone(), slv_vec.clone(), tx_master_to_frame, rx_master_from_frame);
    ecat_master.init_network();

    let slv_idx = 0;
    println!("sm miss count at startup is: {:?}", ecat_master.coe_rd_u32(slv_idx, 0x1C32, 11));
    ecat_master.print_al_status_code(slv_idx); // todo: routinely check al status code

    ecat_master.req_op(); // request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    motn_master.init_axes(&mut ecat_master); // and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid

    //_ecat_state_change_test(&mut ecat_master, slv_idx);
    //_read_pdo_maps(&mut ecat_master, slv_idx);

    let num_slaves = ecat_master.get_number_of_slaves();
    // todo: perhaps add api for placing an entire group into CSP mode, and call the conveyor seperately
    for slv_idx in 0..num_slaves {
        ecat_master.set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP);
    }

    let axs_vec_clone = axs_vec.clone();

    let _ = std::thread::Builder::new().name("coe rd thread".to_string()).spawn(move|| {
        thrd_rt_pre_opt(std::thread::available_parallelism().unwrap().get() - 2);
        let mut data: [u8; 6] = [0; 6];
        loop {
            for axs_idx in 0..5 {
                std::thread::sleep(std::time::Duration::from_secs(10));
                ecat_master.rd_reg(slv_idx, REG_ADDR_AL_STAT, &mut data);
                print!("axs_idx: {:},  status word: {:},  al status code: 0x{:02x?},      ", axs_idx, axs_vec_clone.lock().unwrap()[axs_idx].sta_wrd, &data);
            }
            println!("");
            //ecat_master.coe_rd_u32(slv_idx, 0x1C32, 11);
            //_slave_coe_obj_test(&mut ecat_master, slv_idx, false);
        }
    });
    
    //let axs_idx = 0; // axis index and slave index do not have to be equal, slaves may also include i.o
    //motn_master._axis_motion_debug(axs_idx);
    //std::process::exit(0);

    let r_xy_max;
    let z_min;
    let z_max;

    const WORLD_LIMIT_CLERANCE: f64 = 5.0;
    let group_config = &config.read().unwrap().groups[0];
    let world_limits_type = group_config.world_limits_type.as_ref().unwrap();
    match world_limits_type {
        WorldLimitsType::CylindricalZ ( cylindrical_z ) => {
            r_xy_max = cylindrical_z.r_xy_max - WORLD_LIMIT_CLERANCE;
            z_min    = cylindrical_z.z_min    + WORLD_LIMIT_CLERANCE;
            z_max    = cylindrical_z.z_max    - WORLD_LIMIT_CLERANCE;
         },
    }

    // world positions
    let a = [ -r_xy_max,       0.0,       z_min,  1.5];
    let b = [       0.0, -r_xy_max,       z_max, -1.5];
    let c = [  r_xy_max,       0.0,       z_min,  1.5];
    let d = [       0.0,  r_xy_max,       z_max, -1.5];
    let e = [       0.0,       0.0, 670.6550879,  0.0];

    // joint positions
    const ZERO_TOOL_JOINT_POS_DEG: f64 = 5.50547044;
    const ZERO_TOOL_JOINT_POS_RAD: f64 = ZERO_TOOL_JOINT_POS_DEG*RAD_PER_DEG;
    let g  = [ 0.0, 0.3, 0.3, -0.4];
    let h  = [ 0.3, 0.0, 0.3,  0.0];
    let i  = [ 0.3, 0.3, 0.0,  0.4];
    let j  = [ 0.0, 0.3, 0.3, -0.4];
    let _z = [ZERO_TOOL_JOINT_POS_RAD, ZERO_TOOL_JOINT_POS_RAD, ZERO_TOOL_JOINT_POS_RAD, 0.0];

    let grp_idx = 0;
    let cnv_idx = 0;
    let prt_idx = 0;

    let prcn = 100; // vel, acc, dec, and jrk traj profile limits as a % of their max value

    // let axs_idx = 0;
    // motn_master.axis_servo_on(axs_idx);
    // motn_master._axis_move_pos_def(axs_idx, ZERO_TOOL_JOINT_POS_RAD, prcn);
    // motn_master._axis_wait_motion_done(axs_idx);
    // loop {}

    let conv_axs_idx = 4;
    motn_master.group_servo_on(grp_idx);
    motn_master.axis_servo_on(conv_axs_idx);
    std::thread::sleep(Duration::from_secs(1)); // wait for servo on and brake release relays

    // start conveyor motion
    motn_master._axis_move_vel_def(conv_axs_idx, 5.0, prcn);
    
    // let axs_idx = 0;
    // loop {
    //     motn_master._axis_move_pos_def(axs_idx, 0.0, prcn);
    //     motn_master._axis_move_pos_def(axs_idx, 1.0, prcn);
    //     motn_master._axis_move_pos_def(axs_idx, 0.0, prcn);
    //     motn_master._axis_move_pos_def(axs_idx, 1.0, prcn);
    //     motn_master._axis_wait_motion_done(axs_idx);
    //     std::thread::sleep(Duration::from_secs(1));
    // }

    const NUM_ROBOTS: usize = 1;
    loop {
        for grp_idx in 0..NUM_ROBOTS {
            motn_master.group_set_payload(grp_idx, None);
            motn_master.group_move_pos_def(grp_idx, &a, CoordType::World, prcn);
            motn_master.group_move_pos_def(grp_idx, &g, CoordType::Joint, prcn);
            motn_master.group_move_pos_def(grp_idx, &b, CoordType::World, prcn);
            motn_master.group_move_pos_def(grp_idx, &h, CoordType::Joint, prcn);
            motn_master.group_set_payload(grp_idx, Some(prt_idx));
            motn_master.group_move_pos_def(grp_idx, &c, CoordType::World, prcn);
            motn_master.group_move_pos_def(grp_idx, &i, CoordType::Joint, prcn);
            motn_master.group_move_pos_def(grp_idx, &d, CoordType::World, prcn);
            motn_master.group_move_pos_def(grp_idx, &j, CoordType::Joint, prcn);
            motn_master.group_set_payload(grp_idx, None);
            motn_master.group_move_pos_def(grp_idx, &g, CoordType::Joint, prcn);
            motn_master.group_move_pos_def(grp_idx, &c, CoordType::World, prcn);
            motn_master.group_move_pos_def(grp_idx, &b, CoordType::World, prcn);
            motn_master.group_wait_motion_done(grp_idx);
            motn_master.group_move_pos_def(grp_idx, &a, CoordType::World, prcn);
            motn_master.group_set_payload(grp_idx, Some(prt_idx));
            motn_master.group_move_pos_def(grp_idx, &g, CoordType::Joint, prcn);
        }

        for grp_idx in 0..NUM_ROBOTS {
            // todo: before an intercept move, the final orientation of the part needs to be accounted for to obtain the total amount of rotation the part needs to be rotated.
            motn_master.group_intercept_conv_def(grp_idx, cnv_idx, prt_idx, Some("B"), prcn);
            // todo: after an intercept move, the next move shall flip the sign of the rz value, to finish the placement
            motn_master.group_move_pos_def(grp_idx, &e, CoordType::World, prcn);
            motn_master.group_wait_motion_done(grp_idx);
            std::thread::sleep(Duration::from_secs(1)); // when running actual mechanism, give ourselves a chance to shutdown the system while it isn't moving
        }
        // end motion at home pos (i.e point 'e') so during simulation starting from zero makes a full repeating animation
    }

    // robot conveyor tracking and part pick psuedo code
    // loop {
    //     pos = camera.get_leading_part_pos();
    //     if pos.is_some() {
    //         delta.conveyor_intercept(pos);  // intersect robot line (x, y, z move) with converyor line (x, y move)
    //         delta.conveyor_decend();        // z move down with x y conveyor tracking
    //         end_effector.engage();          // for vaccum, create vaccume; for clamp, close clamp, todo: if too slow, need to move delta with conveyor
    //         delta.conveyor_lift();          // z move up with x y conveyor tracking
    //     }
    // }

    //_handle.join().expect("cyclic thread handle join failed");
}
