use std::{env, sync::{LazyLock, RwLock}};

use serde::{Serialize, Deserialize};

use crate::constants::{BASE_CYCLE_TIME_US, DEG_PER_RAD, RAD_PER_DEG};

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Server {
    pub ip: [u8; 4],
    pub port: u16,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Ethernet {
    pub interface_name:               Option<String>,
    pub prioritize_usr_space_eth_drv: bool,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct EtherCAT {
    pub esi_file_path:         String,
    pub prioritize_esi_config: bool,
    pub cycle_time:            u32,         // [us]
    pub shift_time:            u32,         // [% cycle time]
    pub rx_frame_timeout:      Option<u32>, // [us] only supported on unix based platforms, i.e Linux or MacOS
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct AxisConfig {
    pub enco_offst: i32,                // [tics]
    pub enco_resol: Option<u32>,        // [tics]
    pub gear_ratio: f64,                // [motor rev/gear rev] for rot axis, [motor rev/screw drive mm] for lin axis
    pub slv_idx:    Option<usize>,      // zero indexed position within network, if not provided axis is virtual
    pub linear:     Option<bool>,       // optional lin axis flag for axis position user unit selection, default is rot axis
    pub min_pos:    Option<f64>,        // [rads] for rot axis, [mm] for lin axis
    pub max_pos:    Option<f64>,        // [rads] for rot axis, [mm] for lin axis
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct GantryConfig {
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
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

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub enum JointType {
    Revolute,
    Prismatic,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct SerialDHConfig {
    pub theta:       Vec<f64>,       // [rad] z rotation,    theta offset for revolute joints, theta (constant) for prismatic joints
    pub a:           Vec<f64>,       // [mm]  x displacement
    pub d:           Vec<f64>,       // [mm]  z displacement, disp offset for prismatic joints, disp (constant) for revolute joints
    pub alpha:       Vec<f64>,       // [deg] x rotation
    pub joint_type:  Vec<JointType>,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub enum GroupType {
    Gantry   ( GantryConfig ),
    Delta    ( DeltaConfig ),
    SerialDH ( SerialDHConfig ),
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct CylindricalZConfig {
    pub z_min:                f64,      // [mm]
    pub z_max:                f64,      // [mm]
    pub r_xy_max:             f64,      // [mm]
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub enum WorldLimitsType {
    CylindricalZ ( CylindricalZConfig )
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct GroupConfig {
    pub axs_idx_vec:          Vec<usize>,  // [axis indexes]
    pub pos:                  [f64; 6],    // [x, y, z, Rx, Ry, Rz], robot position relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub blending:             Option<String>,
    pub group_type:           GroupType,
    pub world_limits_type:    Option<WorldLimitsType>,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct CameraConfig {
    pub id:            String,          // Camera string identifier, <Vendor name>-<Serial number>
    pub exposure_time: f64,             // Image capture exposure time [us]
    pub pixel_size:    f64,             // camera pixel size [um]
    pub focal_length:  f64,             // lense focal length [mm]
    pub pos:           [f64; 6],        // [x, y, z, Rx, Ry, Rz], camera position relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub fixed_image_path: Option<String>, // optional fixed image path incase no actual camera is present, used for simulation mode
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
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

#[derive(Debug, Default, Serialize, Deserialize, PartialEq, Clone)]
pub struct Config {
    pub server:               Option<Server>,
    pub ethernet:             Ethernet,
    pub ethercat:             EtherCAT,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub axes:                 Vec<AxisConfig>,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub groups:               Vec<GroupConfig>,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub cameras:              Vec<CameraConfig>,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub conveyors:            Vec<ConveyorConfig>,
    #[serde(skip_serializing_if = "Vec::is_empty", default)]
    pub parts:                Vec<PartConfig>,
}

impl Default for Ethernet {
    fn default() -> Self {
        Self {
            interface_name:               None,
            prioritize_usr_space_eth_drv: true,
        }
    }
}

impl Default for EtherCAT {
    fn default() -> Self {
        Self {
            esi_file_path:         "ESI/".to_owned(),
            prioritize_esi_config: true,
            cycle_time:            3000,
            shift_time:            30,
            rx_frame_timeout:      Some(750),
        }
    }
}

pub static CONFIG: LazyLock<RwLock<Config>> = LazyLock::new(|| RwLock::new(read_config_file(&get_config_file_path() )));

#[derive(PartialEq, Clone, Copy)]
pub enum UnitConvert {
    ToUser,
    FromUser,
}

// todo: user units need to come from the config file, and maybe rad or deg or perhaps even encoder tics
pub fn val_unit_convert(val: &mut f64, unit_convert: UnitConvert) {
    match unit_convert {
        UnitConvert::ToUser   => *val *= DEG_PER_RAD,
        UnitConvert::FromUser => *val *= RAD_PER_DEG,
    };
}

pub fn option_unit_convert(val: &mut Option<f64>, unit_convert: UnitConvert) {
    if val.is_some() {
        val_unit_convert(val.as_mut().unwrap(), unit_convert);
    }
}

pub fn world_unit_convert(pos: &mut [f64], unit_convert: UnitConvert) {
    for i in 3..6 {
        val_unit_convert(&mut pos[i], unit_convert);
    }
}

pub fn is_axis_linear(axis: &AxisConfig) -> bool {
    axis.linear.is_some() && *axis.linear.as_ref().unwrap()
}

pub fn convert_config(config: &mut Config, unit_convert: UnitConvert) {

    for axis in config.axes.iter_mut() {
        if !is_axis_linear(axis) { // linear axes should not be converted and should remain in [mm]
            option_unit_convert(&mut axis.min_pos, unit_convert);
            option_unit_convert(&mut axis.max_pos, unit_convert);
        }
    }

    for group in config.groups.iter_mut() {
        world_unit_convert(&mut group.pos, unit_convert);

        match &mut group.group_type {
            GroupType::SerialDH( serial_dh_config ) => {
                for i in 0..serial_dh_config.theta.len() {
                    val_unit_convert(&mut serial_dh_config.theta[i], unit_convert);
                    val_unit_convert(&mut serial_dh_config.alpha[i], unit_convert);
                }
            },
            GroupType::Delta( delta_config)  => {
                for i in 0..delta_config.motor_angles.len() {
                    val_unit_convert(&mut delta_config.motor_angles[i], unit_convert);
                }
            },
            GroupType::Gantry(..) => {},
        }
    }

    for camera in config.cameras.iter_mut() {
        world_unit_convert(&mut camera.pos, unit_convert);
    }

    for conveyor in config.conveyors.iter_mut() {
        world_unit_convert(&mut conveyor.pos, unit_convert);
    }
}

fn get_config_file_path() -> String {
    let config_file_path = env::args().nth(1);
    if config_file_path.is_none() {
        return "".to_owned()
    }
    config_file_path.unwrap()
}

pub fn read_config_file(config_file_path: &str) -> Config {

    let mut config: Config = if !config_file_path.is_empty() {
        serde_yaml::from_reader(std::fs::File::open(config_file_path).unwrap()).unwrap()
    }
    else {
        println!("No config file path provided, config will use default values");
        Config::default()
    };

    let cycle_time = config.ethercat.cycle_time;
    if cycle_time % 250 != 0 {
        println!("Warning: unsupported cycle time of {} us found in config file!", cycle_time);
        config.ethercat.cycle_time = (cycle_time as f64 / (BASE_CYCLE_TIME_US as f64)).round() as u32 * BASE_CYCLE_TIME_US as u32;
        println!("Warning: a cycle time of {} us shall be used instead", config.ethercat.cycle_time );
        println!("Warning: only cycle time multiples of 250 us are supported");
    }

    convert_config(&mut config, UnitConvert::FromUser);

    config
}

pub fn write_config_file(mut config: Config) {

    let mut config_file_path = get_config_file_path();
    if config_file_path.is_empty() {
        config_file_path = "app_config.yml".to_owned();
        println!("No config file path provided, config will be written to the default file path: ./app_config.yml")
    }

    convert_config(&mut config, UnitConvert::ToUser);

    let writer = std::fs::OpenOptions::new().write(true).truncate(true).open(config_file_path).unwrap();
    serde_yaml::to_writer(writer, &config).expect("config serialization failed");
}

pub fn get_delta_config(group_config: &GroupConfig) -> &DeltaConfig {
    let mut delta_config_option = None;
    match &group_config.group_type {
        GroupType::Delta ( delta_config ) => {
            delta_config_option = Some(delta_config);
        },
        GroupType::Gantry   ( .. ) => { },
        GroupType::SerialDH ( .. ) => { },
    }
    delta_config_option.unwrap()
}