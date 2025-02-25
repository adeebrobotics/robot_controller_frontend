use std::sync::{LazyLock, RwLock};

use serde::{Serialize, Deserialize};

use crate::{constants::BASE_CYCLE_TIME_US, utilities::transforms::{deg_to_rad, deg_to_rad_pos, rad_to_deg, rad_to_deg_pos}};

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Server {
    pub ip: [u8; 4],
    pub port: u16,
}

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
pub struct Ethernet {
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
    pub enco_offst:  i32,               // [tics]
    pub enco_resol:  Option<u32>,       // [tics]
    pub gear_ratio:  f64,               // [motor rev/gear rev] for rot axis, [motor rev/screw drive mm] for lin axis
    pub network_idx: Option<usize>,     // zero indexed position within network, if not provided axis is virtual
    pub linear:      Option<bool>,      // optional lin axis flag for axis position user unit selection, default is rot axis
    pub min_pos:     Option<f64>,       // [rads] for rot axis, [mm] for lin axis
    pub max_pos:     Option<f64>,       // [rads] for rot axis, [mm] for lin axis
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
    pub joint_pos_min_vec:    Vec<f64>,    // [deg]
    pub joint_pos_max_vec:    Vec<f64>,    // [deg]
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

#[derive(Debug, Serialize, Deserialize, PartialEq, Clone)]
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

