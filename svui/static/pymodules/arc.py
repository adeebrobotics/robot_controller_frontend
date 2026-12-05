import requests
import json
import time
import random
from math import pi
from enum import Enum
import sys

# server = "http://127.0.0.1:55000/api"                 # for running python scripts on local machine
server = sys.modules['__main__'].SERVER_URL + '/api'  # for running python scripts in web based UI

class CoordType(Enum):
    Joint = 0
    World = 1

def u16_to_str(val):
    return f"{val:#0{6}X}"

def req_and_poll_rsp(path, payload = {}, output_error = True):

    cmd_idx = random.getrandbits(64)

    payload["cmd_idx"] = cmd_idx
    payload["rslt"] = 0xFFFF
    payload["done"] = False

    server_path = server + path
    requests.post(server_path, json=payload)

    while 1:
        time.sleep(0.05)
        response = json.loads(requests.get(server_path + "/" + str(cmd_idx) ).content)
        if response["done"]:
            if output_error and response["rslt"] != 0:
                print("server command: " + path + ", failed with error code: " + u16_to_str(response["rslt"]))
            return response

######################################################################################################

def get_config():
    response = requests.get(server + "/get_config")
    return json.loads(response.content)["config"]

def read_config(file_name):
    response = requests.get(server + "/read_config/" + file_name)
    return json.loads(response.content)["config"]

def load_config(file_name):
    response = requests.get(server + "/load_config/" + file_name)
    return json.loads(response.content)["config"]

def save_config(config, file_name = ""):
    cmd = {}
    cmd["config"]    = config
    cmd["file_name"] = file_name
    requests.post(server + "/save_config", json=cmd)

def get_config_files():
    response = requests.get(server + "/get_config_files")
    return json.loads(response.content)

config = {}

def get_config_cache():
    global config
    if not config:
        config = get_config()
    return config

######################################################################################################

def init_network():
    req_and_poll_rsp("/init_network")

def init_axes():
    req_and_poll_rsp("/init_axes")

def req_preop():
    req_and_poll_rsp("/req_preop")

def req_op():
    req_and_poll_rsp("/req_op")

def get_number_of_slaves():
    cmd = {}
    cmd["num_slaves"] = 0xFFFF
    rsp = req_and_poll_rsp("/get_number_of_slaves", cmd)
    return rsp["num_slaves"]

def get_number_of_coe_objects(slv_idx):
    cmd = {}
    cmd["slv_idx"]     = slv_idx
    cmd["num_objects"] = 0xFFFF
    rsp = req_and_poll_rsp("/get_number_of_coe_objects", cmd)
    return rsp["num_objects"]

def get_coe_object_info(slv_idx, obj_idx, sub_index):
    cmd = {}
    cmd["slv_idx"]        = slv_idx
    cmd["obj_idx"]        = obj_idx
    cmd["sub_index"]      = sub_index

    cmd["index"]          = 0xFFFF
    cmd["base_data_type"] = ""
    cmd["name"]           = ""
    cmd["access"]         = ""
    cmd["elements"]       = 0xFFFF

    rsp = req_and_poll_rsp("/get_coe_object_info", cmd)
    return rsp

def get_interfaces():
    cmd = {}
    cmd["interfaces"] = []
    rsp = req_and_poll_rsp("/get_interfaces", cmd)
    return rsp["interfaces"]

def set_cia402_op_mode(slv_idx, op_mode):
    cmd = {}
    cmd["slv_idx"] = slv_idx
    cmd["op_mode"] = op_mode
    req_and_poll_rsp("/set_cia402_op_mode", cmd)

def coe_rd_u8(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0xFF
    rsp = req_and_poll_rsp("/coe_rd_u8", cmd)
    return rsp["val"]

def coe_wr_u8(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    req_and_poll_rsp("/coe_wr_u8", cmd)

def coe_rd_u16(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0xFFFF
    rsp = req_and_poll_rsp("/coe_rd_u16", cmd)
    return rsp["val"]

def coe_wr_u16(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    req_and_poll_rsp("/coe_wr_u16", cmd)

def coe_rd_u32(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0xFFFFFFFF
    rsp = req_and_poll_rsp("/coe_rd_u32", cmd)
    return rsp["val"]

def coe_wr_u32(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    req_and_poll_rsp("/coe_wr_u32", cmd)

######################################################################################################

def axis_servo_on(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_servo_on", cmd)

def axis_servo_off(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_servo_off", cmd)

def axis_move_pos(end_pos, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_pos"] = end_pos
    req_and_poll_rsp("/axis_move_pos", cmd)

def axis_move_vel(end_vel, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_vel"] = end_vel
    req_and_poll_rsp("/axis_move_vel", cmd)

def axis_move_rel(rel_pos, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["rel_pos"] = rel_pos
    req_and_poll_rsp("/axis_move_rel", cmd)

def axis_move_home(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_move_home", cmd)

def axis_get_curr_pos(axs_idx):
    cmd = {}
    cmd["axs_idx"]  = axs_idx
    cmd["curr_pos"] = 0
    rsp = req_and_poll_rsp("/axis_get_curr_pos", cmd)
    return rsp["curr_pos"]

def axis_write_dig_out(axs_idx, bit_off, val):
    cmd = {}
    cmd["axs_idx"]  = axs_idx
    cmd["bit_off"]  = bit_off
    cmd["val"]      = val
    req_and_poll_rsp("/axis_write_dig_out", cmd)

def axis_read_dig_in(axs_idx, bit_off):
    cmd = {}
    cmd["axs_idx"]  = axs_idx
    cmd["bit_off"]  = bit_off
    cmd["val"]      = False
    rsp = req_and_poll_rsp("/axis_read_dig_in", cmd)
    return rsp["val"]

def axis_motion_done(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["val"]     = False
    rsp = req_and_poll_rsp("/axis_motion_done", cmd)
    return rsp["val"]

def axis_quick_stop(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_quick_stop", cmd)

def axis_get_alarms(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["alarms"]  = []
    rsp = req_and_poll_rsp("/axis_get_alarms", cmd)
    return rsp["alarms"]

def axis_clear_alarms(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_clear_alarms", cmd)

def axis_zero(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_zero", cmd)

def axis_sleep(t_tot, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["t_tot"]   = t_tot
    req_and_poll_rsp("/axis_sleep", cmd)

def axis_set_spd_prcn(prcn, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/axis_set_spd_prcn", cmd)

def axis_get_spd_prcn(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["prcn"]    = 0
    rsp = req_and_poll_rsp("/axis_get_spd_prcn", cmd)
    return rsp["prcn"]

######################################################################################################

def conv_get_spd(cnv_idx = 0):
    cmd = {}
    cmd["cnv_idx"] = cnv_idx
    cmd["cnv_spd"] = 0
    rsp = req_and_poll_rsp("/conv_get_spd", cmd)
    return rsp["cnv_spd"]

def conv_set_spd(cnv_spd, cnv_idx = 0):
    cmd = {}
    cmd["cnv_idx"] = cnv_idx
    cmd["cnv_spd"] = cnv_spd
    req_and_poll_rsp("/conv_set_spd", cmd)

######################################################################################################

def conv_calibrate_pos(cnv_idx = 0, cam_idx = 0):
    cmd = {}
    cmd["cnv_idx"] = cnv_idx
    cmd["cam_idx"] = cam_idx
    req_and_poll_rsp("/conv_calibrate_pos", cmd)

def conv_cam_calibrate_pos(grp_idx = 0, cnv_idx = 0, cam_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["cam_idx"] = cam_idx
    req_and_poll_rsp("/conv_cam_calibrate_pos", cmd)

def cont_calibrate_pos(cnt_idx = 0, cam_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["cam_idx"] = cam_idx
    req_and_poll_rsp("/cont_calibrate_pos", cmd)

def cont_cam_calibrate_pos(grp_idx = 0, cnt_idx = 0, cam_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["cam_idx"] = cam_idx
    req_and_poll_rsp("/cont_cam_calibrate_pos", cmd)

######################################################################################################


def cont_set_empty(cnt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    req_and_poll_rsp("/cont_set_empty", cmd)

def cont_set_full(cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    req_and_poll_rsp("/cont_set_full", cmd)

def cont_not_empty(cnt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["val"]     = False
    rsp = req_and_poll_rsp("/cont_not_empty", cmd)
    return rsp["val"]

def cont_not_full(cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["val"]     = False
    rsp = req_and_poll_rsp("/cont_not_full", cmd)
    return rsp["val"]

def clear_alarms():
    cmd = {}
    req_and_poll_rsp("/clear_alarms", cmd)

def emergency_stop():
    cmd = {}
    req_and_poll_rsp("/emergency_stop", cmd)

######################################################################################################

def group_servo_on(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_servo_on", cmd)

def group_servo_off(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_servo_off", cmd)

def group_move_pos(end_pos, coord_type, grp_idx = 0):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["end_pos"]    = end_pos
    cmd["coord_type"] = coord_type
    req_and_poll_rsp("/group_move_pos", cmd)

def group_move_rel(rel_pos, coord_type, grp_idx = 0):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["rel_pos"]    = rel_pos
    cmd["coord_type"] = coord_type
    req_and_poll_rsp("/group_move_rel", cmd)

def group_move_home(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_move_home", cmd)

def group_write_dig_out(axs_idx, bit_off, val, grp_idx = 0):
    cmd = {}
    cmd["grp_idx"]  = grp_idx
    cmd["axs_idx"]  = axs_idx
    cmd["bit_off"]  = bit_off
    cmd["val"]      = val
    req_and_poll_rsp("/group_write_dig_out", cmd)

def group_motion_done(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["val"]     = False
    rsp = req_and_poll_rsp("/group_motion_done", cmd)
    return rsp["val"]

def group_end_eff_engage(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_end_eff_engage", cmd)

def group_end_eff_eject(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_end_eff_eject", cmd)

def group_end_eff_clear(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_end_eff_clear", cmd)

#########################################################

def group_conv_intercept_pickup(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, output_error = False):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["label"]   = label
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_conv_intercept_pickup", cmd, output_error)

def group_conv_intercept_dropoff(drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_conv_intercept_dropoff", cmd)

def group_conv_descend(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    req_and_poll_rsp("/group_conv_descend", cmd)

def group_conv_track_pickup(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    req_and_poll_rsp("/group_conv_track_pickup", cmd)

def group_conv_track_dropoff(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    req_and_poll_rsp("/group_conv_track_dropoff", cmd)

def group_conv_ascend(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    req_and_poll_rsp("/group_conv_ascend", cmd)

def group_conv_pickup(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, output_error = False):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["label"]   = label
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_conv_pickup", cmd, output_error)

def group_conv_dropoff(drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_conv_dropoff", cmd)

#########################################################

def group_cont_intercept_dropoff(drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_cont_intercept_dropoff", cmd)

def group_cont_intercept_pickup(drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_cont_intercept_pickup", cmd)

def group_cont_intercept_pickup_idx(i_idx, j_idx, k_idx, drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    cmd["i_idx"]   = i_idx
    cmd["j_idx"]   = j_idx
    cmd["k_idx"]   = k_idx
    return req_and_poll_rsp("/group_cont_intercept_pickup_idx", cmd)

def group_cont_descend(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    req_and_poll_rsp("/group_cont_descend", cmd)

def group_cont_track_dropoff(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    req_and_poll_rsp("/group_cont_track_dropoff", cmd)

def group_cont_track_pickup(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    req_and_poll_rsp("/group_cont_track_pickup", cmd)

def group_cont_ascend(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    req_and_poll_rsp("/group_cont_ascend", cmd)

def group_cont_dropoff(drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_cont_dropoff", cmd)

def group_cont_pickup(drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    return req_and_poll_rsp("/group_cont_pickup", cmd)

def group_cont_pickup_idx(i_idx, j_idx, k_idx, drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    cmd["i_idx"]   = i_idx
    cmd["j_idx"]   = j_idx
    cmd["k_idx"]   = k_idx
    return req_and_poll_rsp("/group_cont_pickup_idx", cmd)

#########################################################

def group_get_bgn_pos(coord_type, grp_idx = 0):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["coord_type"] = coord_type
    cmd["bgn_pos"]    = []
    rsp = req_and_poll_rsp("/group_get_bgn_pos", cmd)
    return rsp["bgn_pos"]

def group_get_curr_pos(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["joint_pos"]  = []
    cmd["world_pos"]  = []
    rsp = req_and_poll_rsp("/group_get_curr_pos", cmd)
    return (rsp["joint_pos"], rsp["world_pos"])

def group_quick_stop(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_quick_stop", cmd)

def group_get_alarms(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["alarms"]  = []
    rsp = req_and_poll_rsp("/group_get_alarms", cmd)
    return rsp["alarms"]

def group_clear_alarms(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_clear_alarms", cmd)

def group_zero(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_zero", cmd)

def group_sleep(t_tot, grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["t_tot"] = t_tot
    req_and_poll_rsp("/group_sleep", cmd)

def group_set_spd_prcn(prcn, grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/group_set_spd_prcn", cmd)

def group_get_spd_prcn(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["prcn"]    = 0
    rsp = req_and_poll_rsp("/group_get_spd_prcn", cmd)
    return rsp["prcn"]

#########################################################
#########################################################
#########################################################
# helper api's

def init_controller():
    init_network()
    req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid

def axis_motion_done_wait(axs_idx):
    while 1:
        if axis_motion_done(axs_idx):
            return

def group_motion_done_wait(grp_idx = 0):
    while 1:
        if group_motion_done(grp_idx):
            return

#########################################################

def group_conv_intercept_pickup_timeout(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, timeout = 5):

    t0 = time.time()
    while time.time() - t0 < timeout:
        rsp = group_conv_intercept_pickup(label, drop_rz, grp_idx, cnv_idx, prt_idx)
        if rsp["rslt"] == 0:
            return True
    print("conv pickup failed, prt_idx: " + str(prt_idx) + ", with label: " + label + " not found")
    return False

def group_conv_pickup_timeout(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, timeout = 5):
    rslt = group_conv_intercept_pickup_timeout(label, drop_rz, grp_idx, cnv_idx, prt_idx, timeout)
    if rslt:
        group_conv_descend(grp_idx, cnv_idx)
        group_conv_track_pickup(grp_idx, cnv_idx)
        group_conv_ascend(grp_idx, cnv_idx)
    return rslt

#########################################################

def conv_set_spd_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    cnv_idx = cycle_config["cnv_idx"]
    cnv_spd = cycle_config["cnv_spd"]

    if cnv_spd is not None: # this config item is optional
        conv_set_spd(cnv_spd, cnv_idx)

#########################################################

def group_set_spd_prcn_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    prcn    = cycle_config["prcn"]
    group_set_spd_prcn(prcn, grp_idx)

def group_servo_on_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    group_servo_on(grp_idx)

def group_move_home_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    group_move_home(grp_idx)

def cont_set_empty_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    cont_set_empty(cnt_idx)

def cont_set_full_cyc(cyc_idx = 0, prt_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]
    cont_set_full(cnt_idx, prt_idx)

def cont_not_full_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    return cont_not_full(cnt_idx)

def cont_not_empty_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    return cont_not_empty(cnt_idx)

def group_motion_done_wait_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    group_motion_done_wait(grp_idx)

# waits for a rising edge on the start signal
def start_signal_wait_cyc(cyc_idx = 0):
    signal_config = get_config_cache()["cycles"][cyc_idx]["start_signal"]
    axs_idx = signal_config["axs_idx"]
    bit_off = signal_config["bit_off"]
    delay   = signal_config["delay"]

    while axis_read_dig_in(axs_idx, bit_off):
        time.sleep(delay)

    while not axis_read_dig_in(axs_idx, bit_off):
        time.sleep(delay)
    return

# generates a pulse output
def done_signal_output_cyc(cyc_idx = 0):
    signal_config = get_config_cache()["cycles"][cyc_idx]["done_signal"]
    axs_idx = signal_config["axs_idx"]
    bit_off = signal_config["bit_off"]
    delay   = signal_config["delay"]

    axis_write_dig_out(axs_idx, bit_off, True)
    axis_sleep(delay, axs_idx)
    axis_write_dig_out(axs_idx, bit_off, False)

def group_conv_to_cont_cyc(label = "", cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    cnv_idx = cycle_config["cnv_idx"]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]
    timeout = cycle_config["cnv_pickup_timeout"]

    rz_grp = get_config_cache()["groups"]    [grp_idx]["pos"][5]
    rz_cnt = get_config_cache()["containers"][cnt_idx]["pos"][5]

    drop_rz = rz_cnt - rz_grp
    if group_conv_pickup_timeout(label, drop_rz, grp_idx, cnv_idx, prt_idx, timeout):
        group_cont_dropoff(drop_rz, grp_idx, cnt_idx, prt_idx)
        group_motion_done_wait(grp_idx)

def group_cont_to_conv_cyc(cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    cnv_idx = cycle_config["cnv_idx"]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]

    rz_grp = get_config_cache()["groups"]   [grp_idx]["pos"][5]
    rz_cnv = get_config_cache()["conveyors"][cnv_idx]["pos"][5]

    drop_rz = rz_cnv - rz_grp
    if group_cont_pickup(drop_rz, grp_idx, cnt_idx, prt_idx):
        group_conv_dropoff(drop_rz, grp_idx, cnv_idx, prt_idx)
        group_motion_done_wait(grp_idx)

def group_cont_to_conv_idx_drop_rz_cyc(i_idx, j_idx, k_idx, drop_rz = 0, cyc_idx = 0):
    cycle_config = get_config_cache()["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    cnv_idx = cycle_config["cnv_idx"]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]

    if group_cont_pickup_idx(i_idx, j_idx, k_idx, drop_rz, grp_idx, cnt_idx, prt_idx):
        group_conv_dropoff(drop_rz, grp_idx, cnv_idx, prt_idx)
        group_motion_done_wait(grp_idx)

#########################################################

def autorun_cyc(cyc_idx = 0):

    cycle_type = get_config_cache()["cycles"][cyc_idx]["cycle_type"]

    init_controller()

    group_set_spd_prcn_cyc(cyc_idx)
    group_servo_on_cyc(cyc_idx)
    group_move_home_cyc(cyc_idx)
    group_motion_done_wait_cyc(cyc_idx)

    conv_set_spd_cyc(cyc_idx)

    while 1:
        if start_signal_wait_cyc(cyc_idx):

            if cycle_type == "CnvToCnt":
                cont_set_empty_cyc(cyc_idx)
                while cont_not_full_cyc(cyc_idx):
                    group_conv_to_cont_cyc("", cyc_idx)

            elif cycle_type == "CntToCnv":
                cont_set_full_cyc(cyc_idx)
                while cont_not_empty_cyc(cyc_idx):
                    group_cont_to_conv_cyc(cyc_idx)

            done_signal_output_cyc(cyc_idx)

#########################################################
def u8_to_s8(val):
    if val > 0x7F:
        val -= 0x100
    return val
    
def u16_to_s16(val):
    if val > 0x7FFF:
        val -= 0x10000
    return val

def u32_to_s32(val):
    if val > 0x7FFFFFFF:
        val -= 0x100000000
    return val

def get_coe_val_as_str(rsp):
    slv_idx   = rsp["slv_idx"]
    index     = rsp["index"]
    sub_index = rsp["sub_index"]
    type      = rsp["base_data_type"]
    elements  = rsp["elements"]
 
    if type == "USINT": # u8
        if sub_index == 0 and elements > 1:
            return f"> {coe_rd_u8(slv_idx, index, sub_index)} <"
        return f"0x{coe_rd_u8(slv_idx, index, sub_index):02X}"
    elif type == "UINT": # u16
        return f"0x{coe_rd_u16(slv_idx, index, sub_index):04X}"
    elif type == "UDINT": # u32
        return f"0x{coe_rd_u32(slv_idx, index, sub_index):08X}"
    elif type == "SINT": # s8
        return str(u8_to_s8(coe_rd_u8(slv_idx, index, sub_index)))
    elif type == "INT": # s16
        return str(u16_to_s16(coe_rd_u16(slv_idx, index, sub_index)))
    elif type == "DINT": # s32
        return str(u32_to_s32(coe_rd_u32(slv_idx, index, sub_index)))
    else:
        return ""

def get_coe_object_info_inst(slv_idx, obj_idx, sub_index):
    return json.loads(requests.get(server + "/get_coe_object_info_inst/" + str(slv_idx) + "/" + str(obj_idx) + "/" + str(sub_index) ).content)

def print_coe_object_rsp(rsp):

    if rsp["rslt"] == 0:
        index          = rsp["index"]
        sub_index      = rsp["sub_index"]
        base_data_type = rsp["base_data_type"]
        name           = rsp["name"]
        access         = rsp["access"]

        value = get_coe_val_as_str(rsp)

        print(f"0x{index:04X}:{sub_index:02X}   " + f"{name:<85}" + "    "  + f"{access:<2}" + "      " + f"{base_data_type:<5}" + "   " + value)
    return rsp["rslt"] == 0

def print_coe_objects(slv_idx):
    num_objects = get_number_of_coe_objects(slv_idx)

    print("Index       Name                                                                                     Flags   Type   Value")

    for obj_idx in range(num_objects):
        rsp = get_coe_object_info_inst(slv_idx, obj_idx, 0)

        if print_coe_object_rsp(rsp):
            elements = rsp["elements"]

            for sub_index in range(1, elements):
                rsp = get_coe_object_info_inst(slv_idx, obj_idx, sub_index)
                print_coe_object_rsp(rsp)

#########################################################

ERROR_ALARM_OFFSET = 0x1000

JOINT_VEL_LIMITS_ERR = 0x100B
JOINT_VEL_LIMITS_ALM = JOINT_VEL_LIMITS_ERR + ERROR_ALARM_OFFSET