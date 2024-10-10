use serde::{Serialize, Deserialize};

use crate::constants::{BASE_CYCLE_TIME_US, RAD_PER_DEG};

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct Ethernet {
    pub prioritize_usr_space_eth_drv: bool,
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct EtherCAT {
    pub esi_file_path:         String,
    pub prioritize_esi_config: bool,
    pub cycle_time:            u32,     // [us]
    pub shift_time:            u32,     // [% cycle time]
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct AxisConfig {
    pub enco_offst:  i32,               // [tics]
    pub enco_resol:  Option<u32>,       // [tics]
    pub gear_ratio:  f64,               // [motor rev/gear rev] for rot axis, [motor rev/screw drive mm] for lin axis
    pub network_idx: Option<usize>,     // zero indexed position within network, if not provided axis is virtual
    pub linear:      Option<bool>,      // optional lin axis flag for axis position user unit selection, default is rot axis
    pub min_pos:     Option<f64>,       // [rads] for rot axis, [mm] for lin axis
    pub max_pos:     Option<f64>,       // [rads] for rot axis, [mm] for lin axis
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct GantryConfig {
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct DeltaConfig {
    pub base_radius:          f64,      // [mm]
    pub base_offset:          f64,      // [mm]
    pub upper_arm_length:     f64,      // [mm]
    pub lower_arm_length:     f64,      // [mm]
    pub platform_offset:      f64,      // [mm]
    pub platform_radius:      f64,      // [mm]
    pub motor_angles:         [f64; 3], // [deg]

    // dynamics params
    pub upper_arm_mass:       f64,      // [Kg]
    pub lower_arm_mass:       f64,      // [Kg]
    pub lower_plate_mass:     f64,      // [Kg]
    pub upper_arm_cm_radius:  f64,      // [mm]
    pub upper_arm_cm_inertia: f64,      // [Kg.mm^2]
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub enum GroupType {
    Gantry ( GantryConfig ),
    Delta  ( DeltaConfig ),
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct CylindricalZConfig {
    pub z_min:                f64,      // [mm]
    pub z_max:                f64,      // [mm]
    pub r_xy_max:             f64,      // [mm]
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub enum WorldLimitsType {
    CylindricalZ ( CylindricalZConfig )
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct GroupConfig {
    pub axs_idx_vec:          Vec<usize>,  // [axis indexes]
    pub joint_pos_min_vec:    Vec<f64>,    // [deg]
    pub joint_pos_max_vec:    Vec<f64>,    // [deg]
    pub pos:                  [f64; 6],    // [x, y, z, Rx, Ry, Rz], robot position relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub blending:             Option<String>,
    pub group_type:           GroupType,
    pub world_limits_type:    Option<WorldLimitsType>,
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct CameraConfig {
    pub id:            String,          // Camera string identifier, <Vendor name>-<Serial number>
    pub exposure_time: f64,             // Image capture exposure time [us]
    pub pixel_size:    f64,             // camera pixel size [um]
    pub focal_length:  f64,             // lense focal length [mm]
    pub pos:           [f64; 6],        // [x, y, z, Rx, Ry, Rz], camera position relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct ConveyorConfig {
    pub width:       f64,               // [mm]
    pub length:      f64,               // [mm]
    pub cam_idx_vec: Vec<usize>,        // [axis indexes]
    pub pos:         [f64; 6],          // [x, y, z, Rx, Ry, Rz], conveyor position relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub descend_dist: f64,              // [mm]
    pub end_eff_delay: f64,             // [s]
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct PartConfig {
    pub width:            f64,         // [mm]
    pub length:           f64,         // [mm]
    pub height:           f64,         // [mm]
    pub mass:             f64,         // [Kg]
    pub inertia_zz:       f64,         // [Kg*mm^2]
    pub label:            String,      // "", "alphabetic", "alphanumeric", or "text" used for +180 deg orientation detection
    pub max_linear_error: f64,         // [%]
}

#[derive(Debug, Serialize, Deserialize, PartialEq)]
pub struct Config {
    pub ethernet:             Ethernet,
    pub ethercat:             EtherCAT,
    pub axes:                 Vec<AxisConfig>,
    pub groups:               Vec<GroupConfig>,
    pub cameras:              Vec<CameraConfig>,
    pub conveyors:            Vec<ConveyorConfig>,
    pub parts:                Vec<PartConfig>,
}

fn pos_deg_to_rad(pos: &mut [f64; 6]){
    pos[3] *= RAD_PER_DEG;
    pos[4] *= RAD_PER_DEG;
    pos[5] *= RAD_PER_DEG;
}

pub fn get_config(dir: &str) -> Config {
    let mut config: Config = serde_yaml::from_reader(std::fs::File::open(dir).unwrap()).unwrap();

    let cycle_time = config.ethercat.cycle_time;
    if cycle_time % 250 != 0 {
        println!("Warning: unsupported cycle time of {} us found in config file!", cycle_time);
        config.ethercat.cycle_time = (cycle_time as f64 / (BASE_CYCLE_TIME_US as f64)).round() as u32 * BASE_CYCLE_TIME_US as u32;
        println!("Warning: a cycle time of {} us shall be used instead", config.ethercat.cycle_time );
        println!("Warning: only cycle time multiples of 250 us are supported");
    }

    for group in config.groups.iter_mut() {
        pos_deg_to_rad(&mut group.pos);
    }

    for camera in config.cameras.iter_mut() {
        pos_deg_to_rad(&mut camera.pos);
    }

    for conveyor in config.conveyors.iter_mut() {
        pos_deg_to_rad(&mut conveyor.pos);
    }

    config
}

pub fn get_delta_config(group_config: &GroupConfig) -> &DeltaConfig {
    let mut delta_config_option = None;
    match &group_config.group_type {
        GroupType::Delta ( delta_config ) => {
            delta_config_option = Some(delta_config);
        },
        GroupType::Gantry ( .. ) => { }
    }
    delta_config_option.unwrap()
}