from pyscript import fetch
# import requests
import json
import time
from math import pi
# from enum import Enum

# class CoordType(Enum):
#     Joint = 0
#     World = 1


def test():
    return time.time()

async def req_and_poll_res(path, payload = {}):
    server = "http://127.0.0.1:5000"
    server_path = server + path
    if payload == {}:
        res = await fetch(server_path, method='POST')
    else:
        res = await fetch(server_path, method='POST', json=payload)

    while 1:
        time.sleep(0.1)
        resjson = await fetch(server_path, method='GET')
        response = json.loads(await resjson.text())
        if type(response) is list and response[0]:
            return response[1]
        if type(response) is bool and response:
            break

    return res

# def req_and_poll_res(path, payload = {}):
#     server = "http://127.0.0.1:5000"
#     server_path = server + path
#     if payload == {}:
#         requests.post(server_path)
#     else:
#         requests.post(server_path, json=payload)

#     while 1:
#         time.sleep(0.1)
#         response = json.loads(requests.get(server_path).content)
#         if type(response) is list and response[0]:
#             return response[1]
#         if type(response) is bool and response:
#             break

# ######################################################################################################

#requests.post(server + "/set_ecat_mode", json=json.loads('{ "mode":"op"}'))

def get_config():
    response = fetch(server + "/get_config", method='GET')
    return json.loads(response.text())

def set_config(config):
    response = fetch(server + "/set_config", json=config, method='POST')


def init_network():
    req_and_poll_res("/init_network")

def init_axes():
    req_and_poll_res("/init_axes")

def req_preop():
    req_and_poll_res("/req_preop")

def req_op():
    req_and_poll_res("/req_op")

def axis_servo_on(axs_idx):
    req_and_poll_res("/axis_servo_on", json.loads(str(axs_idx)))

def axis_servo_off(axs_idx):
    req_and_poll_res("/axis_servo_off", json.loads(str(axs_idx)))

def group_servo_on(grp_idx):
    req_and_poll_res("/group_servo_on", json.loads(str(grp_idx)))

def group_servo_off(grp_idx):
    req_and_poll_res("/group_servo_off", json.loads(str(grp_idx)))

def get_number_of_slaves():
    return req_and_poll_res("/get_number_of_slaves")

def set_cia402_op_mode(slv_idx, op_mode):
    req_and_poll_res("/set_cia402_op_mode", json.loads(str([slv_idx, op_mode])))

def axis_move_vel_def(axs_idx, cnv_spd_rad_per_sec, prcn):
    req_and_poll_res("/axis_move_vel_def", json.loads(str([axs_idx, cnv_spd_rad_per_sec, prcn])))

def set_conv_spd(cnv_idx, cnv_spd):
    req_and_poll_res("/set_conv_spd", json.loads(str([cnv_idx, cnv_spd])))

# def group_move_pos_def(grp_idx, home_joint_pos, coord_type, prcn):
#     if coord_type == CoordType.Joint:
#         coord_type = 0
    
#     if coord_type == CoordType.World:
#         coord_type = 1
    
#     req_and_poll_res("/group_move_pos_def", json.loads(str([grp_idx, home_joint_pos, coord_type, prcn])))

def group_wait_motion_done(grp_idx):
    req_and_poll_res("/group_wait_motion_done", json.loads(str(grp_idx)))

# returns true if the part was found and the move was added to the motion que
def group_conv_intercept_def(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn):
    data = {}
    data["grp_idx"] = grp_idx
    data["cnv_idx"] = cnv_idx
    data["prt_idx"] = prt_idx
    data["label"]   = label
    data["drop_rz"] = drop_rz
    data["prcn"]    = prcn
    data["success"] = False
    return req_and_poll_res("/group_conv_intercept_def", data)


def group_conv_descend_def(grp_idx, cnv_idx, prt_idx):
    req_and_poll_res("/group_conv_descend_def", json.loads(str([grp_idx, cnv_idx, prt_idx])))

def group_conv_track_def(grp_idx, cnv_idx, prt_idx):
    req_and_poll_res("/group_conv_track_def", json.loads(str([grp_idx, cnv_idx, prt_idx])))

def group_conv_ascend_def(grp_idx, cnv_idx, prt_idx):
    req_and_poll_res("/group_conv_ascend_def", json.loads(str([grp_idx, cnv_idx, prt_idx])))

# def get_group_bgn_pos(grp_idx, coord_type):
#     if coord_type == CoordType.Joint:
#         coord_type = 0
    
#     if coord_type == CoordType.World:
#         coord_type = 1
    
#     return req_and_poll_res("/get_group_bgn_pos", json.loads(str([grp_idx, coord_type])))

def coe_wr_u32(slv_idx, index, sub_index, val):
    data = {}
    data["slv_idx"]   = slv_idx
    data["index"]     = index
    data["sub_index"] = sub_index
    data["val"]       = val
    data["success"]   = False
    req_and_poll_res("/coe_wr_u32", data)