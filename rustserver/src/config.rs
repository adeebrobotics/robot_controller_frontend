use serde::{Deserialize, Serialize};

use crate::models::{
    axes::Axis,
    cameras::Camera,
    conveyors::Conveyor,
    groups::Group,
    parts::Part,
    ethercat::Ethercat,
    ethercat::Ethernet,
};

#[derive(Debug, Deserialize, Clone, Serialize)]
pub struct Controller {
    pub ethernet: Ethernet,
    pub ethercat: Ethercat,
    pub axes: Vec<Axis>,
    pub groups: Vec<Group>,
    pub cameras: Vec<Camera>,
    pub conveyors: Vec<Conveyor>,
    pub parts: Vec<Part>,
}