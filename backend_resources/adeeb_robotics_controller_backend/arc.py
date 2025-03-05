import requests
import json
import time
from math import pi
from enum import Enum

class CoordType(Enum):
    Joint = 0
    World = 1

server = "http://127.0.0.1:5000"

def validate_http_response(response):
    status_messages = {
        404: "Resource not found.",
        400: "Bad request, please check your input.",
        401: "Unauthorized access.",
        403: "Access forbidden.",
    }
    
    if response.status_code in status_messages:
        raise ValueError(status_messages[response.status_code])
    elif response.status_code >= 500:
        raise ValueError("Server error, please try again later.")
    else:
        return response.json()


def req_and_poll_rsp(path, payload = {}):
    payload["done"] = False

    server_path = server + path
    if payload == {}:
        requests.post(server_path)
    else:
        requests.post(server_path, json=payload)

    while 1:
        time.sleep(0.1)
        response = validate_http_response(requests.get(server_path))
        print(response)
        if response["done"]:
            return response

######################################################################################################

#requests.post(server + "/set_ecat_mode", json=json.loads('{ "mode":"op"}'))

def get_config():
    response = requests.get(server + "/get_config")
    return json.loads(response.content)

def set_config(config):
    response = requests.post(server + "/set_config", json=config)



def init_network():
    req_and_poll_rsp("/init_network")

def init_axes():
    req_and_poll_rsp("/init_axes")

def req_preop():
    req_and_poll_rsp("/req_preop")

def req_op():
    req_and_poll_rsp("/req_op")

def axis_servo_on(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_servo_on", cmd)

def axis_servo_off(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_servo_off", cmd)

def group_servo_on(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_servo_on", cmd)

def group_servo_off(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_servo_off", cmd)

def get_number_of_slaves():
    rsp = req_and_poll_rsp("/get_number_of_slaves")
    return rsp["num_slaves"]

def set_cia402_op_mode(slv_idx, op_mode):
    cmd = {}
    cmd["slv_idx"] = slv_idx
    cmd["op_mode"] = op_mode
    req_and_poll_rsp("/set_cia402_op_mode", cmd)

def axis_move_pos_prcn(axs_idx, end_pos, prcn):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_pos"] = end_pos
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/axis_move_pos_prcn", cmd)

def axis_move_vel_prcn(axs_idx, end_vel, prcn):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_vel"] = end_vel
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/axis_move_vel_prcn", cmd)

def axis_move_rel_prcn(axs_idx, rel_pos, prcn):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["rel_pos"] = rel_pos
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/axis_move_rel_prcn", cmd)

def axis_wait_motion_done(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_wait_motion_done", cmd)

def set_conv_spd(cnv_idx, cnv_spd):
    cmd = {}
    cmd["cnv_idx"] = cnv_idx
    cmd["cnv_spd"] = cnv_spd
    req_and_poll_rsp("/set_conv_spd", cmd)

def group_move_pos_prcn(grp_idx, end_pos, coord_type, prcn):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["end_pos"]    = end_pos
    cmd["coord_type"] = coord_type
    cmd["prcn"]       = prcn
    req_and_poll_rsp("/group_move_pos_prcn", cmd)

def group_move_rel_prcn(grp_idx, rel_pos, coord_type, prcn):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["rel_pos"]    = rel_pos
    cmd["coord_type"] = coord_type
    cmd["prcn"]       = prcn
    req_and_poll_rsp("/group_move_rel_prcn", cmd)

def group_wait_motion_done(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_wait_motion_done", cmd)

# returns true if the part was found and the move was added to the motion que
def group_conv_intercept_prcn(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["label"]   = label
    cmd["drop_rz"] = drop_rz
    cmd["prcn"]    = prcn
    cmd["found"]   = False
    return req_and_poll_rsp("/group_conv_intercept_prcn", cmd)

def group_conv_descend_prcn(grp_idx, cnv_idx, prcn):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/group_conv_descend_prcn", cmd)

def group_conv_track_prcn(grp_idx, cnv_idx, prcn):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/group_conv_track_prcn", cmd)

def group_conv_ascend_prcn(grp_idx, cnv_idx, prcn):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prcn"]    = prcn
    req_and_poll_rsp("/group_conv_ascend_prcn", cmd)

def get_group_bgn_pos(grp_idx, coord_type):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["coord_type"] = coord_type
    cmd["bgn_pos"]    = []
    rsp = req_and_poll_rsp("/get_group_bgn_pos", cmd)
    return rsp["bgn_pos"]

def get_group_curr_pos(grp_idx):
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["joint_pos"]  = []
    cmd["world_pos"]  = []
    rsp = req_and_poll_rsp("/get_group_curr_pos", cmd)
    return (rsp["joint_pos"], rsp["world_pos"])

def coe_wr_u32(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    req_and_poll_rsp("/coe_wr_u32", cmd)

def coe_rd_u16(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0
    return req_and_poll_rsp("/coe_rd_u16", cmd)

def coe_wr_u16(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    req_and_poll_rsp("/coe_wr_u16", cmd)