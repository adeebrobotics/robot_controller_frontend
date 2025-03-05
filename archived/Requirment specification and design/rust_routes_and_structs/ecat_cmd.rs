use super::frame_cmd::*;
use rocket::serde::{Serialize, Deserialize};

#[derive(Default, Clone, Copy, PartialEq, Serialize)]
pub struct NumSlvsCmdRsp {
    pub num_slaves: usize,
    pub success:    bool,
    pub done:       bool,
}

#[derive(Default, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct CoeU8Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u8,
    pub done:      bool,
}

#[derive(Default, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct CoeU16Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u16,
    pub done:      bool,
}

#[derive(Default, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct CoeU32Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u32,
    pub done:      bool,
}

#[derive(Default, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Cia402OpModeData {
    pub slv_idx: usize,
    pub op_mode: u8,
    pub done:    bool,
}

