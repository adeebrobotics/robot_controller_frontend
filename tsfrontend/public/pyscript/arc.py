from pyscript import fetch
# import requests
import json
import time
from math import pi

# from enum import Enum

# class CoordType(Enum):
#     Joint = 0
#     World = 1
class CoordType():
    Joint = 0
    World = 1

server = "http://127.0.0.1:5000"

def test():
    return time.time()

def get_table_z_decend_accend(i):
    return 75.0 + i*0.13

async def req_and_poll_res(path, payload = {}):
    
    server_path = server + path
    if payload == {}:
        res = await fetch(server_path, method='POST')
    else:
        print(f'payload: {payload}')
        res = await fetch(server_path, method='POST', json=payload)
    
    print('req_and_poll_res: (path, res status) ', path, res.ok)

    if( not res.ok ):
        print('Failed to req_and_poll_res: ', path, '\nStatus: ', res.status)
        return False

    while True:
        try:
            res = await fetch(server_path, method='GET')
            print(f'{path}: {res.ok}, status: {res.status}')
            rjson = await res.json()
            if type(rjson) is list and rjson[0]:
                return rjson[1]
            elif type(rjson) is bool and rjson:
                break
        except Exception as e:
            print('Exception at req_and_poll_res: Exception caught during polling', e)
            print(f'{path} {res.status} ')
            break

        time.sleep(0.5)

    raise Exception(f'{path} failed to complete')
# ######################################################################################################

#requests.post(server + "/set_ecat_mode", json=json.loads('{ "mode":"op"}'))

async def get_config():
    response = await fetch(server + "/get_config", method='GET')
    if( response.ok ):
        return await response.json()
    else:
        print('Failed to get config: ', response.status)
        return response.status

async def set_config(config):
    response = await fetch(server + "/set_config", json=config, method='POST')
    if( response.ok ):
        return await response.json()
    else:
        print('Failed to set config: ', response.status)
        return response.status

async def init_network():
    try:
        await req_and_poll_res("/init_network")
    except Exception as e:
        print('Exception at init_network: ', e)

async def init_axes():
    try:
        await req_and_poll_res("/init_axes")
    except Exception as e:
        print('Exception at init_axes: ', e)

async def req_preop():
    try:
        await req_and_poll_res("/req_preop")
    except Exception as e:
        print('Exception at req_preop: ', e)

async def req_op():
    try:
        await req_and_poll_res("/req_op")
    except Exception as e:
        print('Exception at req_op: ', e)

async def axis_servo_on(axs_idx):
    try:
        await req_and_poll_res("/axis_servo_on", json.loads(str(axs_idx)))  
    except Exception as e:
        print('Exception at axis_servo_on: ', e)

async def axis_servo_off(axs_idx):
    try:
        await req_and_poll_res("/axis_servo_off", json.loads(str(axs_idx)))
    except Exception as e:
        print('Exception at axis_servo_off: ', e)

async def group_servo_on(grp_idx):
    try:
        await req_and_poll_res("/group_servo_on", json.loads(str(grp_idx)))
    except Exception as e:
        print('Exception at group_servo_on: ', e)

async def group_servo_off(grp_idx):
    try:
        await req_and_poll_res("/group_servo_off", json.loads(str(grp_idx)))
    except Exception as e:
        print('Exception at group_servo_off: ', e)

async def get_number_of_slaves():
    try:
        nslaves = await req_and_poll_res("/get_number_of_slaves")
        print('get_number_of_slaves', nslaves, type(nslaves))
        return int(nslaves)
    except Exception as e:
        print('Exception at get_number_of_slaves: ', e)

    # What should we do for these errors?
    return 0

async def set_cia402_op_mode(slv_idx, op_mode):
    data = {
        "slv_idx": slv_idx,
        "op_mode": op_mode
    }
    print('set_cia402_op_mode: ', slv_idx, op_mode)
    try:
        await req_and_poll_res("/set_cia402_op_mode", data)
    except Exception as e:
        print('Exception at set_cia402_op_mode: ', e)

async def axis_move_vel_def(axs_idx, cnv_spd_rad_per_sec, prcn):
    data = {
        "axs_idx": axs_idx,
        "cnv_spd_rad_per_sec": cnv_spd_rad_per_sec,
        "prcn": prcn
    }
    try:
        await req_and_poll_res("/axis_move_vel_def", data)
    except Exception as e:
        print('Exception at axis_move_vel_def: ', e)

async def set_conv_spd(cnv_idx, cnv_spd):
    data = {
        "cnv_idx": cnv_idx,
        "cnv_spd": cnv_spd
    }
    try:
        await req_and_poll_res("/set_conv_spd", data)
    except Exception as e:
        print('Exception at set_conv_spd: ', e)

def group_move_pos_def(grp_idx, home_joint_pos, coord_type, prcn):
    if coord_type == CoordType.Joint:
        coord_type = 0
    
    if coord_type == CoordType.World:
        coord_type = 1

    data = {
        "grp_idx": grp_idx,
        "home_joint_pos": home_joint_pos,
        "coord_type": coord_type,
        "prcn": prcn
    }
    try:
        await req_and_poll_res("/group_move_pos_def", data)
    except Exception as e:
        print('Exception at group_move_pos_def: ', e)

async def group_wait_motion_done(grp_idx):
    try:
        await req_and_poll_res("/group_wait_motion_done", json.loads(str(grp_idx)))
    except Exception as e:
        print('Exception at group_wait_motion_done: ', e)

# returns true if the part was found and the move was added to the motion que
async def group_conv_intercept_def(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn):
    data = {}
    data["grp_idx"] = grp_idx
    data["cnv_idx"] = cnv_idx
    data["prt_idx"] = prt_idx
    data["label"]   = label
    data["drop_rz"] = drop_rz
    data["prcn"]    = prcn
    data["success"] = False
    try:
        return await req_and_poll_res("/group_conv_intercept_def", data)
    except Exception as e:
        print('Exception at group_conv_intercept_def: ', e)


async def group_conv_descend_def(grp_idx, cnv_idx, prt_idx):
    data = {
        "grp_idx": grp_idx,
        "cnv_idx": cnv_idx,
        "prt_idx": prt_idx
    }
    try:
        await req_and_poll_res("/group_conv_descend_def", data)
    except Exception as e:
        print('Exception at group_conv_descend_def: ', e)

async def group_conv_track_def(grp_idx, cnv_idx, prt_idx):
    data = {
        "grp_idx": grp_idx,
        "cnv_idx": cnv_idx,
        "prt_idx": prt_idx
    }
    try:
        await req_and_poll_res("/group_conv_track_def", data)
    except Exception as e:
        print('Exception at group_conv_track_def: ', e)

async def group_conv_ascend_def(grp_idx, cnv_idx, prt_idx):
    data = {
        "grp_idx": grp_idx,
        "cnv_idx": cnv_idx,
        "prt_idx": prt_idx
    }
    try:
        await req_and_poll_res("/group_conv_ascend_def", data)
    except Exception as e:
        print('Exception at group_conv_ascend_def: ', e)

async def get_group_bgn_pos(grp_idx, coord_type):
    if coord_type == CoordType.Joint:
        coord_type = 0
    
    if coord_type == CoordType.World:
        coord_type = 1
    
    data = {
        "grp_idx": grp_idx,
        "coord_type": coord_type
    }
    try:
        res1 = await req_and_poll_res("/get_group_bgn_pos", data)
        print('get_group_bgn_pos: ', res1)
    except Exception as e:
        print('Exception at get_group_bgn_pos: ', e)

async def coe_wr_u32(slv_idx, index, sub_index, val):
    data = {}
    data["slv_idx"]   = slv_idx
    data["index"]     = index
    data["sub_index"] = sub_index
    data["val"]       = val
    data["success"]   = False
    try:
        await req_and_poll_res("/coe_wr_u32", data)
    except Exception as e:
        print('Exception at coe_wr_u32: ', e)
