use std::{env, path::Path, println, sync::{LazyLock, RwLock}};

use serde::{Serialize, Deserialize};

use crate::constants::{BASE_CYCLE_TIME_US, DEG_PER_RAD, RAD_PER_DEG};

pub const DEFAULT_ENCO_RESOL_BITS: u8 = 20;  // although many motors are over 20 bits, its safer to use the smaller value
pub const DEFAULT_RATED_TRQ: u32 = 1270;     // default rated trq used for virtual axes (400W Yaskawa or Omron servo motor)

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Server {
    pub ip: [u8; 4],
    pub port: u16,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Debug {
    pub log_level: u8,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Ethernet {
    pub interface_name:               Option<String>,
    pub prioritize_usr_space_eth_drv: bool,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone, Copy)]
pub enum DCSyncMode {
    MasterShift,
    SlaveShift,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct EtherCAT {
    pub esi_file_path:         String,
    pub prioritize_esi_config: bool,
    #[serde(default)]
    pub dc_sync_mode:          DCSyncMode,
    pub cycle_time:            u32,         // [us]
    pub shift_time:            u32,         // [% cycle time]
    pub rx_frame_timeout:      Option<u32>, // [us] only supported on unix based platforms, i.e Linux or MacOS
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct MoveProfile {
    pub max_vel: f64,
    pub max_acc: f64,
    pub max_dec: f64,
    pub max_jrk: f64,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct MoveParams {
    pub rotational: MoveProfile,
    pub linear: MoveProfile,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct AxisConfig {
    pub enco_offst: i32,                // [tics]
    pub enco_resol: Option<u8>,         // [bits]
    pub rated_trq:  Option<u32>,        // [mN.m], motor rated torque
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

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone, Copy)]
pub enum WorldType {
    XYZ,
    XYZRz,
    XYZRxyz,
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
pub enum EndEffType {
    Suction,  // this supports consistent label alignment if text is identifiable via AI (this is the default mode)
    Gripper,  // can not always support text label aligment, due to restrictions with gripping orientation during pickup
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct DigSignal {
    pub axs_idx: usize,
    pub bit_off: u8,
    pub delay:   f64,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct EndEffConfig {
    pub r#type: Option<EndEffType>,
    pub engage: DigSignal,
    pub eject:  Option<DigSignal>,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct GroupConfig {
    pub axs_idx_vec:          Vec<usize>,  // [axis indexes]
    pub pos:                  [f64; 6],    // [x, y, z, Rx, Ry, Rz], robot position relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub blending:             Option<String>,
    pub group_type:           GroupType,
    pub world_limits_type:    Option<WorldLimitsType>,
    pub end_eff:              Option<EndEffConfig>,
    pub model_name:           Option<String>,    // optional name of robot model and name of folder inside web-based UI code for glb files used in 3D simulation
    pub world_type:           WorldType,         // coord system used for world position command and feedback, i.e [x, y, z, Rz] vs [x, y, z, Rx, Ry, Rz]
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
    pub width:         f64,             // [mm]
    pub length:        f64,             // [mm]
    pub cam_idx_vec: Vec<usize>,        // [cam indexes] used for position calibration, and locating parts on the conveyor
    pub pos:         [f64; 6],          // [x, y, z, Rx, Ry, Rz], conveyor pos relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub descend_dist: f64,              // [mm]
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct ContainerConfig {
    pub width:         f64,             // [mm]
    pub length:        f64,             // [mm]
    pub height:        f64,             // [mm]
    pub width_space:   f64,             // [mm]
    pub length_space:  f64,             // [mm]
    pub cam_idx_vec: Vec<usize>,        // [cam indexes] used for position calibration
    pub pos:         [f64; 6],          // [x, y, z, Rx, Ry, Rz], container pos relative to world frame, rotation convension: x-y′-z″ (intrinsic rotations)
    pub descend_dist: f64,              // [mm]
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

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub enum CycleType {
    CnvToCnt,
    CntToCnv,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct CycleConfig {
    pub grp_idx:             usize,
    pub cnv_idx:             usize,
    pub cnt_idx:             usize,
    pub prt_idx:             usize,
    pub prcn:                u8,
    pub cnv_pickup_timeout:  f64,       // [s], how long a conveyor intercept or pickup call keeps attempting to find a part using the camera
    pub cnv_spd:             Option<f64>, // conveyor speed needed when cycle_type is container to conveyor, used during conveyor drop off, eliminates the need for a camera
    pub cycle_type:          CycleType,
    pub start_signal:        DigSignal, // digital input  signal
    pub done_signal:         DigSignal, // digital output signal
}

#[derive(Debug, Default, Serialize, Deserialize, PartialEq, Clone)]
#[serde(default)]
pub struct Config {
    pub server:               Server,
    pub debug:                Debug,
    pub ethernet:             Ethernet,
    pub ethercat:             EtherCAT,
    pub move_params:          MoveParams,
    pub axes:                 Vec<AxisConfig>,
    pub groups:               Vec<GroupConfig>,
    pub cameras:              Vec<CameraConfig>,
    pub conveyors:            Vec<ConveyorConfig>,
    pub containers:           Vec<ContainerConfig>,
    pub parts:                Vec<PartConfig>,
    pub cycles:               Vec<CycleConfig>,
}

#[derive(Debug, Default, Serialize, Deserialize, PartialEq, Clone)]
pub struct ConfigSaveData {
    pub config:    Config,
    pub file_name: String,
}

impl Default for Server {
    fn default() -> Self {
        Self {
            ip: [0, 0, 0, 0],
            port: 55000,
        }
    }
}

impl Default for Debug {
    fn default() -> Self {
        Self {
            log_level: 0,
        }
    }
}

impl Default for Ethernet {
    fn default() -> Self {
        Self {
            interface_name:               None,
            prioritize_usr_space_eth_drv: true,
        }
    }
}

impl Default for DCSyncMode {
    fn default() -> Self {
        Self::MasterShift
    }
}

impl Default for EtherCAT {
    fn default() -> Self {
        Self {
            esi_file_path:         "ESI/".to_owned(),
            prioritize_esi_config: true,
            dc_sync_mode:          DCSyncMode::default(),
            cycle_time:            4000,
            shift_time:            30,
            rx_frame_timeout:      Some(12000),
        }
    }
}

impl Default for MoveParams {
    fn default() -> Self {
        Self {
            rotational: MoveProfile {
                max_vel: 500.0,
                max_acc: 7500.0,
                max_dec: 7500.0,
                max_jrk: 150000.0,
            },
            linear: MoveProfile {
                max_vel: 3000.0,
                max_acc: 110000.0,
                max_dec: 110000.0,
                max_jrk: 2200000.0,
            }
        }
    }
}

impl Default for AxisConfig {
    fn default() -> Self {
        Self {
            enco_offst: 0,
            enco_resol: Some(DEFAULT_ENCO_RESOL_BITS),
            rated_trq:  Some(DEFAULT_RATED_TRQ),
            gear_ratio: 1.0,
            slv_idx:    None,
            linear:     None,
            min_pos:    None,
            max_pos:    None,
        }
    }
}

impl MoveProfile {
    pub fn apply_t_scale(&mut self, t_scale: f64) {
        self.max_vel *= t_scale;
        self.max_acc *= t_scale*t_scale;
        self.max_dec *= t_scale*t_scale;
        self.max_jrk *= t_scale*t_scale*t_scale;
    }

    pub fn apply_scale(&mut self, scale: f64) {
        self.max_vel *= scale;
        self.max_acc *= scale;
        self.max_dec *= scale;
        self.max_jrk *= scale;
    }
}

impl MoveParams {
    pub fn apply_scale(&mut self, scale: f64) {
        self.rotational.apply_scale(scale);
        self.linear.apply_scale(scale);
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

    val_unit_convert(&mut config.move_params.rotational.max_vel, unit_convert);
    val_unit_convert(&mut config.move_params.rotational.max_acc, unit_convert);
    val_unit_convert(&mut config.move_params.rotational.max_dec, unit_convert);
    val_unit_convert(&mut config.move_params.rotational.max_jrk, unit_convert);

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

    for container in config.containers.iter_mut() {
        world_unit_convert(&mut container.pos, unit_convert);
    }
}

const DEFAULT_CONFIG_FILE: &str = "./config_files/app_config.yml";

fn get_config_file_path() -> String {
    let config_file_path = env::args().nth(1);
    if config_file_path.is_none() {
        return DEFAULT_CONFIG_FILE.to_owned();
    }
    config_file_path.unwrap()
}

pub fn read_config_file(config_file_path: &str) -> Config {

    // this api may get called with a non existing default config file path, in which case we use a default config as well
    let mut config: Config = if !config_file_path.is_empty() && Path::new(config_file_path).exists() {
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

pub fn write_config_file(file_name: &str) {

    let file_path;

    if file_name.is_empty() {
        file_path = get_config_file_path();
        if env::args().nth(1).is_none() { // check the arg bec user may run the code with the default config in the cmd line, we shouldn't gen the warn below in such a case
            println!("No config file path provided, config will be written to the default file path: {:}", DEFAULT_CONFIG_FILE)
        }
    }
    else {
        file_path = "config_files/".to_owned() + &file_name;
    }

    // need to create a temporary copy for unit conversion
    let mut config = CONFIG.read().unwrap().clone();

    convert_config(&mut config, UnitConvert::ToUser);

    let writer = std::fs::OpenOptions::new().write(true).truncate(true).create(true).open(file_path).unwrap();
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