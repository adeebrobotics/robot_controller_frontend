#[macro_use] extern crate rocket;

use rocket::http::Header;
use rocket::{Request, Response};
use rocket::fairing::{Fairing, Info, Kind};
use rocket::serde::{Serialize, Deserialize, json::Json};

mod motn_cmd;
mod ecat_cmd;
mod config;

use motn_cmd::*;
use ecat_cmd::*;
use config::*;

//////////////////////////////////////////////////////////////////////////////////////////////////////

#[derive(Serialize, Deserialize)]
pub struct ApiResponse {
    message: String,
}

pub fn str_to_usize(str: &str) -> usize {
    usize::from_str_radix(str, 10).unwrap()
}

#[get("/")]
pub fn api() -> Json<ApiResponse> {
    Json(ApiResponse {
        message: "Hello from rust backend realtime controller server API!".to_string(),
    })
}

#[get("/get_sw_release_version")]
pub fn get_sw_release_version() -> &'static str {
    env!("CARGO_PKG_VERSION")
}

// Note about config units:
// everthing customer facing is in degrees, such as config file and external api
// everything internal is in radians, such as the CONFIG struct and internal api
#[get("/get_config")]
fn get_config() -> Json<Config> {
    println!("get config called");
    let mut config = CONFIG.read().unwrap().clone();
    convert_config(&mut config, UnitConvert::ToUser);
    Json(config)
}

#[post("/set_config", format = "json", data = "<request>")]
fn set_config(mut request: Json<Config>) -> &'static str {
    println!("set config called");
    convert_config(&mut request.0, UnitConvert::FromUser);
    CONFIG.write().unwrap().clone_from(&request.0);
    write_config_file(CONFIG.read().unwrap().clone());
    "set config"
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/init_network", format = "json", data = "<_request>")]
fn init_network_start(_request: Json<EcatCmdData>) {

}

#[get("/init_network/<_cmd_idx>")]
fn init_network_done(_cmd_idx: usize) -> Json<EcatCmdData> {
    
    Json(EcatCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/init_axes", format = "json", data = "<_request>")]
fn init_axes_start(_request: Json<MotnCmdData>) {

}

#[get("/init_axes/<_cmd_idx>")]
fn init_axes_done(_cmd_idx: usize) -> Json<MotnCmdData> {

    Json(MotnCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/req_preop", format = "json", data = "<_request>")]
fn req_preop_start(_request: Json<EcatCmdData>) {

}

#[get("/req_preop/<_cmd_idx>")]
fn req_preop_done(_cmd_idx: usize) -> Json<EcatCmdData> {

    Json(EcatCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/req_op", format = "json", data = "<_request>")]
fn req_op_start(_request: Json<EcatCmdData>) {
}

#[get("/req_op/<_cmd_idx>")]
fn req_op_done(_cmd_idx: usize) -> Json<EcatCmdData> {

    Json(EcatCmdData::default()) // default value will have false for done
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_number_of_slaves", format = "json", data = "<_request>")]
fn get_number_of_slaves_start(_request: Json<NumSlvsEcatData>) {

}

#[get("/get_number_of_slaves/<_cmd_idx>")]
fn get_number_of_slaves_done(_cmd_idx: usize) -> Json<NumSlvsEcatData> {

    Json(NumSlvsEcatData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_number_of_coe_objects", format = "json", data = "<_request>")]
fn get_number_of_coe_objects_start(_request: Json<NumCoeObjEcatData>) {

}

#[get("/get_number_of_coe_objects/<_cmd_idx>")]
fn get_number_of_coe_objects_done(_cmd_idx: usize) -> Json<NumCoeObjEcatData> {

    Json(NumCoeObjEcatData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/get_interfaces", format = "json", data = "<_request>")]
fn get_interfaces_start(_request: Json<InterfacesData>) {

}

#[get("/get_interfaces/<_cmd_idx>")]
fn get_interfaces_done(_cmd_idx: usize) -> Json<InterfacesData> {

    Json(InterfacesData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_wr_u8", format = "json", data = "<_request>")]
fn coe_wr_u8_start(_request: Json<CoeU8Data>) {

}

#[get("/coe_wr_u8/<_cmd_idx>")]
fn coe_wr_u8_done(_cmd_idx: usize) -> Json<CoeU8Data> {

    Json(CoeU8Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_wr_u16", format = "json", data = "<_request>")]
fn coe_wr_u16_start(_request: Json<CoeU16Data>) {

}

#[get("/coe_wr_u16/<_cmd_idx>")]
fn coe_wr_u16_done(_cmd_idx: usize) -> Json<CoeU16Data> {

    Json(CoeU16Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_wr_u32", format = "json", data = "<_request>")]
fn coe_wr_u32_start(_request: Json<CoeU32Data>) {

}

#[get("/coe_wr_u32/<_cmd_idx>")]
fn coe_wr_u32_done(_cmd_idx: usize) -> Json<CoeU32Data> {

    Json(CoeU32Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_rd_u8", format = "json", data = "<_request>")]
fn coe_rd_u8_start(_request: Json<CoeU8Data>) {

}

#[get("/coe_rd_u8/<_cmd_idx>")]
fn coe_rd_u8_done(_cmd_idx: usize) -> Json<CoeU8Data> {

    Json(CoeU8Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_rd_u16", format = "json", data = "<_request>")]
fn coe_rd_u16_start(_request: Json<CoeU16Data>) {

}

#[get("/coe_rd_u1/<_cmd_idx>")]
fn coe_rd_u16_done(_cmd_idx: usize) -> Json<CoeU16Data> {

    Json(CoeU16Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/coe_rd_u32", format = "json", data = "<_request>")]
fn coe_rd_u32_start(_request: Json<CoeU32Data>) {

}

#[get("/coe_rd_u32/<_cmd_idx>")]
fn coe_rd_u32_done(_cmd_idx: usize) -> Json<CoeU32Data> {

    Json(CoeU32Data::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/set_cia402_op_mode", format = "json", data = "<_request>")]
fn set_cia402_op_mode_start(_request: Json<Cia402OpModeData>) {

}

#[get("/set_cia402_op_mode/<_cmd_idx>")]
fn set_cia402_op_mode_done(_cmd_idx: usize) -> Json<Cia402OpModeData> {

    Json(Cia402OpModeData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_servo_on", format = "json", data = "<_request>")]
fn axis_servo_on_start(_request: Json<AxisData>) {

}

#[get("/axis_servo_on/<_cmd_idx>")]
fn axis_servo_on_done(_cmd_idx: usize) -> Json<AxisData> {

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_servo_off", format = "json", data = "<_request>")]
fn axis_servo_off_start(_request: Json<AxisData>) {

}

#[get("/axis_servo_off/<_cmd_idx>")]
fn axis_servo_off_done(_cmd_idx: usize) -> Json<AxisData> {

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_servo_on", format = "json", data = "<_request>")]
fn group_servo_on_start(_request: Json<GroupData>) {

}

#[get("/group_servo_on/<_cmd_idx>")]
fn group_servo_on_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_servo_off", format = "json", data = "<_request>")]
fn group_servo_off_start(_request: Json<GroupData>) {

}

#[get("/group_servo_off/<_cmd_idx>")]
fn group_servo_off_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_pos", format = "json", data = "<_request>")]
fn axis_move_pos_start(_request: Json<AxisMovePosData>) {

}

#[get("/axis_move_pos/<_cmd_idx>")]
fn axis_move_pos_done(_cmd_idx: usize) -> Json<AxisMovePosData> {

    Json(AxisMovePosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_vel", format = "json", data = "<_request>")]
fn axis_move_vel_start(_request: Json<AxisMoveVelData>) {

}

#[get("/axis_move_vel/<_cmd_idx>")]
fn axis_move_vel_done(_cmd_idx: usize) -> Json<AxisMoveVelData> {

    Json(AxisMoveVelData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_rel", format = "json", data = "<_request>")]
fn axis_move_rel_start(_request: Json<AxisMoveRelData>) {

}

#[get("/axis_move_rel/<_cmd_idx>")]
fn axis_move_rel_done(_cmd_idx: usize) -> Json<AxisMoveRelData> {

    Json(AxisMoveRelData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_move_home", format = "json", data = "<_request>")]
fn axis_move_home_start(_request: Json<AxisData>) {

}

#[get("/axis_move_home/<_cmd_idx>")]
fn axis_move_home_done(_cmd_idx: usize) -> Json<AxisData> {

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_get_curr_pos", format = "json", data = "<_request>")]
fn axis_get_curr_pos_start(_request: Json<AxisCurrPosData>) {

}

#[get("/axis_get_curr_pos/<_cmd_idx>")]
fn axis_get_curr_pos_done(_cmd_idx: usize) -> Json<AxisCurrPosData> {

    Json(AxisCurrPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_write_dig_out", format = "json", data = "<_request>")]
fn axis_write_dig_out_start(_request: Json<AxisDigData>) {

}

#[get("/axis_write_dig_out/<_cmd_idx>")]
fn axis_write_dig_out_done(_cmd_idx: usize) -> Json<AxisDigData> {

    Json(AxisDigData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_read_dig_in", format = "json", data = "<_request>")]
fn axis_read_dig_in_start(_request: Json<AxisDigData>) {

}

#[get("/axis_read_dig_in/<_cmd_idx>")]
fn axis_read_dig_in_done(_cmd_idx: usize) -> Json<AxisDigData> {

    Json(AxisDigData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_motion_done", format = "json", data = "<_request>")]
fn axis_motion_done_start(_request: Json<AxisBoolData>) {

}

#[get("/axis_motion_done/<_cmd_idx>")]
fn axis_motion_done_done(_cmd_idx: usize) -> Json<AxisBoolData> {

    Json(AxisBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_quick_stop", format = "json", data = "<_request>")]
fn axis_quick_stop_start(_request: Json<AxisData>) {

}

#[get("/axis_quick_stop/<_cmd_idx>")]
fn axis_quick_stop_done(_cmd_idx: usize) -> Json<AxisData> {

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_get_alarms", format = "json", data = "<_request>")]
fn axis_get_alarms_start(_request: Json<AxisAlarmsData>) {

}

#[get("/axis_get_alarms/<_cmd_idx>")]
fn axis_get_alarms_done(_cmd_idx: usize) -> Json<AxisAlarmsData> {

    Json(AxisAlarmsData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_clear_alarms", format = "json", data = "<_request>")]
fn axis_clear_alarms_start(_request: Json<AxisData>) {

}

#[get("/axis_clear_alarms/<_cmd_idx>")]
fn axis_clear_alarms_done(_cmd_idx: usize) -> Json<AxisData> {

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_zero", format = "json", data = "<_request>")]
fn axis_zero_start(_request: Json<AxisData>) {

}

#[get("/axis_zero/<_cmd_idx>")]
fn axis_zero_done(_cmd_idx: usize) -> Json<AxisData> {

    Json(AxisData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_sleep", format = "json", data = "<_request>")]
fn axis_sleep_start(_request: Json<AxisSleepData>) {

}

#[get("/axis_sleep/<_cmd_idx>")]
fn axis_sleep_done(_cmd_idx: usize) -> Json<AxisSleepData> {

    Json(AxisSleepData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_set_spd_prcn", format = "json", data = "<_request>")]
fn axis_set_spd_prcn_start(_request: Json<AxisSpdPrcnData>) {

}

#[get("/axis_set_spd_prcn/<_cmd_idx>")]
fn axis_set_spd_prcn_done(_cmd_idx: usize) -> Json<AxisSpdPrcnData> {

    Json(AxisSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/axis_get_spd_prcn", format = "json", data = "<_request>")]
fn axis_get_spd_prcn_start(_request: Json<AxisSpdPrcnData>) {

}

#[get("/axis_get_spd_prcn/<_cmd_idx>")]
fn axis_get_spd_prcn_done(_cmd_idx: usize) -> Json<AxisSpdPrcnData> {

    Json(AxisSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/conv_set_spd", format = "json", data = "<_request>")]
fn conv_set_spd_start(_request: Json<ConvSpdData>) {

}

#[get("/conv_set_spd/<_cmd_idx>")]
fn conv_set_spd_done(_cmd_idx: usize) -> Json<ConvSpdData> {

    Json(ConvSpdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_set_empty", format = "json", data = "<_request>")]
fn cont_set_empty_start(_request: Json<ContData>) {

}

#[get("/cont_set_empty/<_cmd_idx>")]
fn cont_set_empty_done(_cmd_idx: usize) -> Json<ContData> {

    Json(ContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_set_full", format = "json", data = "<_request>")]
fn cont_set_full_start(_request: Json<ContPartData>) {

}

#[get("/cont_set_full/<_cmd_idx>")]
fn cont_set_full_done(_cmd_idx: usize) -> Json<ContPartData> {

    Json(ContPartData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_not_empty", format = "json", data = "<_request>")]
fn cont_not_empty_start(_request: Json<ContBoolData>) {

}

#[get("/cont_not_empty/<_cmd_idx>")]
fn cont_not_empty_done(_cmd_idx: usize) -> Json<ContBoolData> {

    Json(ContBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/cont_not_full", format = "json", data = "<_request>")]
fn cont_not_full_start(_request: Json<ContPartBoolData>) {

}

#[get("/cont_not_full/<_cmd_idx>")]
fn cont_not_full_done(_cmd_idx: usize) -> Json<ContPartBoolData> {

    Json(ContPartBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/clear_alarms", format = "json", data = "<_request>")]
fn clear_alarms_start(_request: Json<MotnCmdData>) {

}

#[get("/clear_alarms/<_cmd_idx>")]
fn clear_alarms_done(_cmd_idx: usize) -> Json<MotnCmdData> {

    Json(MotnCmdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/emergency_stop", format = "json", data = "<_request>")]
fn emergency_stop_start(_request: Json<MotnCmdData>) {

}

#[get("/emergency_stop/<_cmd_idx>")]
fn emergency_stop_done(_cmd_idx: usize) -> Json<MotnCmdData> {

    Json(MotnCmdData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_pos", format = "json", data = "<_request>")]
fn group_move_pos_start(_request: Json<GroupMovePosData>) {

}

#[get("/group_move_pos/<_cmd_idx>")]
fn group_move_pos_done(_cmd_idx: usize) -> Json<GroupMovePosData> {

    Json(GroupMovePosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_rel", format = "json", data = "<_request>")]
fn group_move_rel_start(_request: Json<GroupMoveRelData>) {

}

#[get("/group_move_rel/<_cmd_idx>")]
fn group_move_rel_done(_cmd_idx: usize) -> Json<GroupMoveRelData> {

    Json(GroupMoveRelData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_move_home", format = "json", data = "<_request>")]
fn group_move_home_start(_request: Json<GroupData>) {

}

#[get("/group_move_home/<_cmd_idx>")]
fn group_move_home_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_write_dig_out", format = "json", data = "<_request>")]
fn group_write_dig_out_start(_request: Json<GroupDigData>) {

}

#[get("/group_write_dig_out/<_cmd_idx>")]
fn group_write_dig_out_done(_cmd_idx: usize) -> Json<GroupDigData> {

    Json(GroupDigData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_motion_done", format = "json", data = "<_request>")]
fn group_motion_done_start(_request: Json<GroupBoolData>) {

}

#[get("/group_motion_done/<_cmd_idx>")]
fn group_motion_done_done(_cmd_idx: usize) -> Json<GroupBoolData> {

    Json(GroupBoolData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_end_eff_engage", format = "json", data = "<_request>")]
fn group_end_eff_engage_start(_request: Json<GroupData>) {

}

#[get("/group_end_eff_engage/<_cmd_idx>")]
fn group_end_eff_engage_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_end_eff_eject", format = "json", data = "<_request>")]
fn group_end_eff_eject_start(_request: Json<GroupData>) {

}

#[get("/group_end_eff_eject/<_cmd_idx>")]
fn group_end_eff_eject_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_end_eff_clear", format = "json", data = "<_request>")]
fn group_end_eff_clear_start(_request: Json<GroupData>) {

}

#[get("/group_end_eff_clear/<_cmd_idx>")]
fn group_end_eff_clear_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_intercept_pickup", format = "json", data = "<_request>")]
fn group_conv_intercept_pickup_start(_request: Json<GroupConvPickupData>) {

}

#[get("/group_conv_intercept_pickup/<_cmd_idx>")]
fn group_conv_intercept_pickup_done(_cmd_idx: usize) -> Json<GroupConvPickupData> {

    Json(GroupConvPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_intercept_dropoff", format = "json", data = "<_request>")]
fn group_conv_intercept_dropoff_start(_request: Json<GroupConvDropoffData>) {

}

#[get("/group_conv_intercept_dropoff/<_cmd_idx>")]
fn group_conv_intercept_dropoff_done(_cmd_idx: usize) -> Json<GroupConvDropoffData> {

    Json(GroupConvDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_descend", format = "json", data = "<_request>")]
fn group_conv_descend_start(_request: Json<GroupConvData>) {

}

#[get("/group_conv_descend/<_cmd_idx>")]
fn group_conv_descend_done(_cmd_idx: usize) -> Json<GroupConvData> {

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_track_pickup", format = "json", data = "<_request>")]
fn group_conv_track_pickup_start(_request: Json<GroupConvData>) {

}

#[get("/group_conv_track_pickup/<_cmd_idx>")]
fn group_conv_track_pickup_done(_cmd_idx: usize) -> Json<GroupConvData> {

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_track_dropoff", format = "json", data = "<_request>")]
fn group_conv_track_dropoff_start(_request: Json<GroupConvData>) {

}

#[get("/group_conv_track_dropoff/<_cmd_idx>")]
fn group_conv_track_dropoff_done(_cmd_idx: usize) -> Json<GroupConvData> {

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_ascend", format = "json", data = "<_request>")]
fn group_conv_ascend_start(_request: Json<GroupConvData>) {

}

#[get("/group_conv_ascend/<_cmd_idx>")]
fn group_conv_ascend_done(_cmd_idx: usize) -> Json<GroupConvData> {

    Json(GroupConvData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_pickup", format = "json", data = "<_request>")]
fn group_conv_pickup_start(_request: Json<GroupConvPickupData>) {

}

#[get("/group_conv_pickup/<_cmd_idx>")]
fn group_conv_pickup_done(_cmd_idx: usize) -> Json<GroupConvPickupData> {

    Json(GroupConvPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_conv_dropoff", format = "json", data = "<_request>")]
fn group_conv_dropoff_start(_request: Json<GroupConvDropoffData>) {

}

#[get("/group_conv_dropoff/<_cmd_idx>")]
fn group_conv_dropoff_done(_cmd_idx: usize) -> Json<GroupConvDropoffData> {

    Json(GroupConvDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_intercept_dropoff", format = "json", data = "<_request>")]
fn group_cont_intercept_dropoff_start(_request: Json<GroupContDropoffData>) {

}

#[get("/group_cont_intercept_dropoff/<_cmd_idx>")]
fn group_cont_intercept_dropoff_done(_cmd_idx: usize) -> Json<GroupContDropoffData> {

    Json(GroupContDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_intercept_pickup", format = "json", data = "<_request>")]
fn group_cont_intercept_pickup_start(_request: Json<GroupContPickupData>) {

}

#[get("/group_cont_intercept_pickup/<_cmd_idx>")]
fn group_cont_intercept_pickup_done(_cmd_idx: usize) -> Json<GroupContPickupData> {

    Json(GroupContPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_intercept_pickup_idx", format = "json", data = "<_request>")]
fn group_cont_intercept_pickup_idx_start(_request: Json<GroupContPickupIdxData>) {

}

#[get("/group_cont_intercept_pickup_idx/<_cmd_idx>")]
fn group_cont_intercept_pickup_idx_done(_cmd_idx: usize) -> Json<GroupContPickupIdxData> {

    Json(GroupContPickupIdxData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_descend", format = "json", data = "<_request>")]
fn group_cont_descend_start(_request: Json<GroupContData>) {

}

#[get("/group_cont_descend/<_cmd_idx>")]
fn group_cont_descend_done(_cmd_idx: usize) -> Json<GroupContData> {

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_track_dropoff", format = "json", data = "<_request>")]
fn group_cont_track_dropoff_start(_request: Json<GroupContData>) {

}

#[get("/group_cont_track_dropoff/<_cmd_idx>")]
fn group_cont_track_dropoff_done(_cmd_idx: usize) -> Json<GroupContData> {

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_track_pickup", format = "json", data = "<_request>")]
fn group_cont_track_pickup_start(_request: Json<GroupContData>) {

}

#[get("/group_cont_track_pickup/<_cmd_idx>")]
fn group_cont_track_pickup_done(_cmd_idx: usize) -> Json<GroupContData> {

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_ascend", format = "json", data = "<_request>")]
fn group_cont_ascend_start(_request: Json<GroupContData>) {

}

#[get("/group_cont_ascend/<_cmd_idx>")]
fn group_cont_ascend_done(_cmd_idx: usize) -> Json<GroupContData> {

    Json(GroupContData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_dropoff", format = "json", data = "<_request>")]
fn group_cont_dropoff_start(_request: Json<GroupContDropoffData>) {

}

#[get("/group_cont_dropoff/<_cmd_idx>")]
fn group_cont_dropoff_done(_cmd_idx: usize) -> Json<GroupContDropoffData> {

    Json(GroupContDropoffData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_pickup", format = "json", data = "<_request>")]
fn group_cont_pickup_start(_request: Json<GroupContPickupData>) {

}

#[get("/group_cont_pickup/<_cmd_idx>")]
fn group_cont_pickup_done(_cmd_idx: usize) -> Json<GroupContPickupData> {

    Json(GroupContPickupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_cont_pickup_idx", format = "json", data = "<_request>")]
fn group_cont_pickup_idx_start(_request: Json<GroupContPickupIdxData>) {

}

#[get("/group_cont_pickup_idx/<_cmd_idx>")]
fn group_cont_pickup_idx_done(_cmd_idx: usize) -> Json<GroupContPickupIdxData> {

    Json(GroupContPickupIdxData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_bgn_pos", format = "json", data = "<_request>")]
fn group_get_bgn_pos_start(_request: Json<GroupBgnPosData>) {

}

#[get("/group_get_bgn_pos/<_cmd_idx>")]
fn group_get_bgn_pos_done(_cmd_idx: usize) -> Json<GroupBgnPosData> {

    Json(GroupBgnPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_curr_pos", format = "json", data = "<_request>")]
fn group_get_curr_pos_start(_request: Json<GroupCurrPosData>) {

}

#[get("/group_get_curr_pos/<_cmd_idx>")]
fn group_get_curr_pos_done(_cmd_idx: usize) -> Json<GroupCurrPosData> {

    Json(GroupCurrPosData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_quick_stop", format = "json", data = "<_request>")]
fn group_quick_stop_start(_request: Json<GroupData>) {

}

#[get("/group_quick_stop/<_cmd_idx>")]
fn group_quick_stop_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_alarms", format = "json", data = "<_request>")]
fn group_get_alarms_start(_request: Json<GroupAlarmsData>) {

}

#[get("/group_get_alarms/<_cmd_idx>")]
fn group_get_alarms_done(_cmd_idx: usize) -> Json<GroupAlarmsData> {

    Json(GroupAlarmsData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_clear_alarms", format = "json", data = "<_request>")]
fn group_clear_alarms_start(_request: Json<GroupData>) {

}

#[get("/group_clear_alarms/<_cmd_idx>")]
fn group_clear_alarms_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_zero", format = "json", data = "<_request>")]
fn group_zero_start(_request: Json<GroupData>) {

}

#[get("/group_zero/<_cmd_idx>")]
fn group_zero_done(_cmd_idx: usize) -> Json<GroupData> {

    Json(GroupData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_sleep", format = "json", data = "<_request>")]
fn group_sleep_start(_request: Json<GroupSleepData>) {

}

#[get("/group_slee/<_cmd_idx>")]
fn group_sleep_done(_cmd_idx: usize) -> Json<GroupSleepData> {

    Json(GroupSleepData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_set_spd_prcn", format = "json", data = "<_request>")]
fn group_set_spd_prcn_start(_request: Json<GroupSpdPrcnData>) {

}

#[get("/group_set_spd_prcn/<_cmd_idx>")]
fn group_set_spd_prcn_done(_cmd_idx: usize) -> Json<GroupSpdPrcnData> {

    Json(GroupSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[post("/group_get_spd_prcn", format = "json", data = "<_request>")]
fn group_get_spd_prcn_start(_request: Json<GroupSpdPrcnData>) {

}

#[get("/group_get_spd_prcn/<_cmd_idx>")]
fn group_get_spd_prcn_done(_cmd_idx: usize) -> Json<GroupSpdPrcnData> {

    Json(GroupSpdPrcnData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

#[get("/axis_get_curr_pos_inst/<_axs_idx>")]
fn axis_get_curr_pos_inst(_axs_idx: usize) -> Json<AxisCurrPosData> {

    Json(AxisCurrPosData::default())
}

#[get("/group_get_curr_pos_inst/<_grp_idx>")]
fn group_get_curr_pos_inst(_grp_idx: usize) -> Json<GroupCurrPosData> {

    Json(GroupCurrPosData::default())
}

#[get("/axis_get_alarms_inst/<_axs_idx>")]
fn axis_get_alarms_inst(_axs_idx: usize) -> Json<AxisAlarmsData> {

    Json(AxisAlarmsData::default())
}

#[get("/group_get_alarms_inst/<_grp_idx>")]
fn group_get_alarms_inst(_grp_idx: usize) -> Json<GroupAlarmsData> {

    Json(GroupAlarmsData::default())
}

#[get("/get_status_inst")]
fn get_status_inst() -> Json<StatusData> {

    Json(StatusData::default())
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

// below we add cors handling, i.e cross origin request support, see here for more details: https://stackoverflow.com/questions/62412361/how-to-set-up-cors-or-options-for-rocket-rs
// this is basically because the front end is sending requests to a server deferent from the one that served the front end files, so its a matter of security
// this should be safe because we only allow a particular ip and port to do so
// note that in the first answer in the link above, under the section Rocket 0.5, it half works, because it still causes errors messages in rust that the option route was not found
// the section on using rocket_cors in the first answer in the link above, will also not work for us because it requires rust nightly release, which is the non standard rust compiler

pub struct CORS;
#[rocket::async_trait]
impl Fairing for CORS {
    fn info(&self) -> Info {
        Info {
            name: "Add CORS headers to responses",
            kind: Kind::Response
        }
    }

    async fn on_response<'r>(&self, _request: &'r Request<'_>, response: &mut Response<'r>) {

        response.set_header(Header::new("Access-Control-Allow-Origin", "http://127.0.0.1:5173"));
        response.set_header(Header::new("Access-Control-Allow-Methods", "POST, GET, PATCH, OPTIONS"));
        response.set_header(Header::new("Access-Control-Allow-Headers", "*"));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
    }
}

// if a cross origin request is made i.e (CORS), i.e the client is sending requests to a different ip from its server, then the browser as a matter of security, will
// send a "preflight" option request with the same route, i.e if a post /axis/append request is made, the browser will send an option /axis/append request before it
// this is in order to ask the serve if its okay to propagate that request, even if a CORS policy of allow origin is provided as above
// in order not to have to create a seperate options request for every single supported request, we use a wildcard below that responds to all of these preflight requests
// the wildcard below came from the second answer here: https://stackoverflow.com/questions/62412361/how-to-set-up-cors-or-options-for-rocket-rs

// this link explains why a browser like chrome will send a preflight request: https://stackoverflow.com/questions/29954037/why-is-an-options-request-sent-and-can-i-disable-it
#[options("/<_..>")]
pub fn all_options() -> &'static str {
    "all options"
}

////////////////////////////////////////////////////////////////////////////////////////////////////////

fn get_server_ip() -> std::net::IpAddr {
    std::net::IpAddr::from(CONFIG.read().unwrap().server.ip)
}

fn get_server_port() -> u16 {
    CONFIG.read().unwrap().server.port
}

#[rocket::main]
async fn main() -> Result<(), rocket::Error> {
    println!("Launching DUMMY ARC server software release version: {:}", get_sw_release_version());

    let _rocket = rocket::build()
        .attach(CORS)
        .mount("/", routes![
            api,

            get_sw_release_version,

            set_config,
            get_config,

            ///////////////////////////////////////////////////////////////

            init_network_start,
            init_network_done,

            init_axes_start,
            init_axes_done,

            req_preop_start,
            req_preop_done,

            req_op_start,
            req_op_done,

            get_number_of_slaves_start,
            get_number_of_slaves_done,

            get_number_of_coe_objects_start,
            get_number_of_coe_objects_done,

            get_interfaces_start,
            get_interfaces_done,

            coe_rd_u8_start,
            coe_rd_u8_done,

            coe_rd_u16_start,
            coe_rd_u16_done,

            coe_rd_u32_start,
            coe_rd_u32_done,

            coe_wr_u8_start,
            coe_wr_u8_done,

            coe_wr_u16_start,
            coe_wr_u16_done,

            coe_wr_u32_start,
            coe_wr_u32_done,

            set_cia402_op_mode_start,
            set_cia402_op_mode_done,

            ///////////////////////////////////////////////////////////////

            axis_servo_on_start,
            axis_servo_on_done,

            axis_servo_off_start,
            axis_servo_off_done,

            axis_move_pos_start,
            axis_move_pos_done,

            axis_move_vel_start,
            axis_move_vel_done,

            axis_move_rel_start,
            axis_move_rel_done,

            axis_move_home_start,
            axis_move_home_done,

            axis_get_curr_pos_start,
            axis_get_curr_pos_done,

            axis_write_dig_out_start,
            axis_write_dig_out_done,

            axis_read_dig_in_start,
            axis_read_dig_in_done,

            axis_motion_done_start,
            axis_motion_done_done,

            axis_quick_stop_start,
            axis_quick_stop_done,

            axis_get_alarms_start,
            axis_get_alarms_done,

            axis_clear_alarms_start,
            axis_clear_alarms_done,

            axis_zero_start,
            axis_zero_done,

            axis_sleep_start,
            axis_sleep_done,

            axis_set_spd_prcn_start,
            axis_set_spd_prcn_done,

            axis_get_spd_prcn_start,
            axis_get_spd_prcn_done,

            ///////////////////////////////////////////////////////////////

            conv_set_spd_start,
            conv_set_spd_done,

            cont_set_empty_start,
            cont_set_empty_done,

            cont_set_full_start,
            cont_set_full_done,

            cont_not_empty_start,
            cont_not_empty_done,

            cont_not_full_start,
            cont_not_full_done,

            clear_alarms_start,
            clear_alarms_done,
            
            emergency_stop_start,
            emergency_stop_done,

            ///////////////////////////////////////////////////////////////

            group_servo_on_start,
            group_servo_on_done,

            group_servo_off_start,
            group_servo_off_done,

            group_move_pos_start,
            group_move_pos_done,

            group_move_rel_start,
            group_move_rel_done,

            group_move_home_start,
            group_move_home_done,

            group_write_dig_out_start,
            group_write_dig_out_done,

            group_motion_done_start,
            group_motion_done_done,

            ///////////////////////////////////////////////////////////////

            group_end_eff_engage_start,
            group_end_eff_engage_done,

            group_end_eff_eject_start,
            group_end_eff_eject_done,

            group_end_eff_clear_start,
            group_end_eff_clear_done,

            ///////////////////////////////////////////////////////////////

            group_conv_intercept_pickup_start,
            group_conv_intercept_pickup_done,

            group_conv_intercept_dropoff_start,
            group_conv_intercept_dropoff_done,

            group_conv_descend_start,
            group_conv_descend_done,

            group_conv_track_pickup_start,
            group_conv_track_pickup_done,

            group_conv_track_dropoff_start,
            group_conv_track_dropoff_done,

            group_conv_ascend_start,
            group_conv_ascend_done,

            group_conv_pickup_start,
            group_conv_pickup_done,

            group_conv_dropoff_start,
            group_conv_dropoff_done,

            ///////////////////////////////////////////////////////////////

            group_cont_intercept_dropoff_start,
            group_cont_intercept_dropoff_done,

            group_cont_intercept_pickup_start,
            group_cont_intercept_pickup_done,

            group_cont_intercept_pickup_idx_start,
            group_cont_intercept_pickup_idx_done,

            group_cont_descend_start,
            group_cont_descend_done,

            group_cont_track_dropoff_start,
            group_cont_track_dropoff_done,

            group_cont_track_pickup_start,
            group_cont_track_pickup_done,

            group_cont_ascend_start,
            group_cont_ascend_done,

            group_cont_dropoff_start,
            group_cont_dropoff_done,

            group_cont_pickup_start,
            group_cont_pickup_done,

            group_cont_pickup_idx_start,
            group_cont_pickup_idx_done,

            ///////////////////////////////////////////////////////////////

            group_get_bgn_pos_start,
            group_get_bgn_pos_done,

            group_get_curr_pos_start,
            group_get_curr_pos_done,

            group_quick_stop_start,
            group_quick_stop_done,

            group_get_alarms_start,
            group_get_alarms_done,

            group_clear_alarms_start,
            group_clear_alarms_done,

            group_zero_start,
            group_zero_done,

            group_sleep_start,
            group_sleep_done,

            group_set_spd_prcn_start,
            group_set_spd_prcn_done,

            group_get_spd_prcn_start,
            group_get_spd_prcn_done,

            ///////////////////////////////////////////////////////////////

            axis_get_curr_pos_inst,
            group_get_curr_pos_inst,

            axis_get_alarms_inst,
            group_get_alarms_inst,

            get_status_inst,

            ///////////////////////////////////////////////////////////////

            all_options,
        ])
        .configure(rocket::Config {
            address: get_server_ip(),
            port: get_server_port(),
            ..Default::default()
        })
        .launch()
        .await?;
    Ok(())
}
