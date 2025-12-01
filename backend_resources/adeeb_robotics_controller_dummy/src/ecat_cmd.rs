use rocket::serde::{Serialize, Deserialize};

#[derive(Default, Debug, Clone, Copy, PartialEq)]
pub enum EcatErr {
    _VerStrLenInsuf = 0x0001,
    _InvalidSlvIdx  = 0x0002,
    _UnInitaSlvIdx  = 0x0003,
    _UnInitStatAddr = 0x0004,
    _WorkCntNotIncr = 0x0005,
    _FrameRecvTmOut = 0x0006,
    _FrmCmdMismatch = 0x0007,
    _ESIFileNotFond = 0x0008,
    _SMDatNotFndSSI = 0x0009, // SM data cat section not found in SSI
    _RegRspMismatch = 0x000A,
    _SSIMaxByteLeng = 0x000B,
    _CoEMboxMaxPoll = 0x000C, // Max retries reached, while polling coe sm1 responce mbox ready status
    _CoEMBoxEmergnc = 0x000D,
    _CoEMBoxAbrtCod = 0x000E,
    _CiaOpModMaxRtr = 0x000F,
    _EctCmdMismatch = 0x0010, // Ecat command mismatch

    #[default]
    UnspecifiedErr = 0x0FFF, // unspecified ecat error
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct EcatCmdData {
    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

impl Default for EcatCmdData {
    fn default() -> Self {
        EcatCmdData {
            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct LinkUpEcatData {
    pub link_up:    bool,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

impl Default for LinkUpEcatData {
    fn default() -> Self {
        LinkUpEcatData {
            link_up: true,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct InterfacesData {
    pub interfaces: Vec<String>,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

impl Default for InterfacesData {
    fn default() -> Self {
        InterfacesData {
            interfaces: vec![],

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct NumSlvsEcatData {
    pub num_slaves: usize,

    pub cmd_idx:    usize,
    pub rslt:       u16,
    pub done:       bool,
}

impl Default for NumSlvsEcatData {
    fn default() -> Self {
        NumSlvsEcatData {
            num_slaves: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct NumCoeObjEcatData {
    pub slv_idx:     usize,
    pub num_objects: usize,

    pub cmd_idx:     usize,
    pub rslt:        u16,
    pub done:        bool,
}

impl Default for NumCoeObjEcatData {
    fn default() -> Self {
        NumCoeObjEcatData {
            slv_idx: 0,
            num_objects: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct CoeU8Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u8,

    pub cmd_idx:   usize,
    pub rslt:      u16,
    pub done:      bool,
}

impl Default for CoeU8Data {
    fn default() -> Self {
        CoeU8Data {
            slv_idx: 0,
            index: 0,
            sub_index: 0,
            val: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct CoeU16Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u16,

    pub cmd_idx:   usize,
    pub rslt:      u16,
    pub done:      bool,
}

impl Default for CoeU16Data {
    fn default() -> Self {
        CoeU16Data {
            slv_idx: 0,
            index: 0,
            sub_index: 0,
            val: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct CoeU32Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u32,

    pub cmd_idx:   usize,
    pub rslt:      u16,
    pub done:      bool,
}

impl Default for CoeU32Data {
    fn default() -> Self {
        CoeU32Data {
            slv_idx: 0,
            index: 0,
            sub_index: 0,
            val: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}

#[derive(Clone, PartialEq, Serialize, Deserialize)]
pub struct Cia402OpModeData {
    pub slv_idx: usize,
    pub op_mode: u8,

    pub cmd_idx: usize,
    pub rslt:    u16,
    pub done:    bool,
}

impl Default for Cia402OpModeData {
    fn default() -> Self {
        Cia402OpModeData {
            slv_idx: 0,
            op_mode: 0,

            cmd_idx: 0,
            rslt: 0,
            done: true,
        }
    }
}
