use serde::{Deserialize, Serialize};
use std::sync::RwLock; // Import RwLock

use crate::models::{
    axes::Axis,
    cameras::Camera,
    conveyors::Conveyor,
    groups::Group,
    parts::Part,
    ethercat::Ethercat,
    ethercat::Ethernet,
};

#[derive(Debug, Deserialize, Serialize)]
pub struct Controller {
    pub ethernet: Ethernet,
    pub ethercat: Ethercat,
    pub axes: RwLock<Vec<Axis>>,
    pub groups: RwLock<Vec<Group>>,
    pub cameras: RwLock<Vec<Camera>>,
    pub conveyors: RwLock<Vec<Conveyor>>,
    pub parts: RwLock<Vec<Part>>,
}

impl Controller {
    pub fn remove_last_axis(&self) {
        let mut axes = self.axes.write().unwrap();
        axes.pop();
    }
}

impl Clone for Controller {
    fn clone(&self) -> Self {
        Controller {
            ethernet: self.ethernet.clone(),
            ethercat: self.ethercat.clone(),
            axes: RwLock::new(self.axes.read().unwrap().clone()),
            groups: RwLock::new(self.groups.read().unwrap().clone()),
            cameras: RwLock::new(self.cameras.read().unwrap().clone()),
            conveyors: RwLock::new(self.conveyors.read().unwrap().clone()),
            parts: RwLock::new(self.parts.read().unwrap().clone()),
        }
    }
}