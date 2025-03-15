use rocket::serde::{Serialize, Deserialize};

#[repr(u16)]
#[derive(Default, Debug, Clone, Copy, PartialEq)]
pub enum EcatErr {
    InvalidSlvIdx  = 0x0001,
    UnInitaSlvIdx  = 0x0002,
    UnInitStatAddr = 0x0003,
    WorkCntNotIncr = 0x0004,
    FrameRecvTmOut = 0x0005,
    FrmCmdMismatch = 0x0006,
    ESIFileNotFond = 0x0007,
    SMDatNotFndSSI = 0x0008, // SM data cat section not found in SSI
    RegRspMismatch = 0x0009,
    SSIMaxByteLeng = 0x000A,
    CoEMboxMaxPoll = 0x000B, // Max retries reached, while polling coe sm1 responce mbox ready status
    CoEMBoxEmergnc = 0x000C,
    CoEMBoxAbrtCod = 0x000D,
    CiaOpModMaxRtr = 0x000E,
    EctCmdMismatch = 0x000F, // Ecat command mismatch

    #[default]
    UnspecifiedErr = 0x0FFF, // unspecified ecat error
}

impl Into<u16> for EcatErr {
    fn into(self) -> u16 {
        self as u16
    }
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct EcatCmdData {
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct LinkUpEcatData {
    pub link_up:    bool,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct InterfacesData {
    pub interfaces: Vec<String>,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct NumSlvsEcatData {
    pub num_slaves: usize,
    pub rslt:       u16,
    pub done:       bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct CoeU8Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u8,
    pub rslt:      u16,
    pub done:      bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct CoeU16Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u16,
    pub rslt:      u16,
    pub done:      bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct CoeU32Data {
    pub slv_idx:   usize,
    pub index:     u16,
    pub sub_index: u8,
    pub val:       u32,
    pub rslt:      u16,
    pub done:      bool,
}

#[derive(Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct Cia402OpModeData {
    pub slv_idx: usize,
    pub op_mode: u8,
    pub rslt:    u16,
    pub done:    bool,
}

#[derive(Clone, PartialEq)]
pub enum EcatCmd {
    InitNetwork { data: EcatCmdData },
    ReqPreOp    { data: EcatCmdData },
    ReqOp       { data: EcatCmdData },

    IsLinkUp  { data: LinkUpEcatData },
    GetIntrf  { data: InterfacesData },
    GetNumSlvs{ data: NumSlvsEcatData },

    CoeRdU8   { data: CoeU8Data },
    CoeWrU8   { data: CoeU8Data },

    CoeRdU16  { data: CoeU16Data },
    CoeWrU16  { data: CoeU16Data },

    CoeRdU32  { data: CoeU32Data },
    CoeWrU32  { data: CoeU32Data },

    SetCia402OpMode { data: Cia402OpModeData },

    ResetFrame { data: EcatCmdData },
}