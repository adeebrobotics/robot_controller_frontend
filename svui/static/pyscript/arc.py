import json
import time
from math import pi

# Detect if we're running in PyScript environment
is_pyscript = False
try:
    from pyscript import fetch
    is_pyscript = True
except ImportError:
    import requests
    # In regular Python environment, use standard enum
    from enum import Enum

# Simple enum implementation for MicroPython which doesn't have enum module
class SimpleEnum:
    @classmethod
    def __init_subclass__(cls):
        # Create reverse lookup
        cls._value_to_name = {}
        for key in dir(cls):
            if not key.startswith('_'):
                value = getattr(cls, key)
                if not callable(value):
                    cls._value_to_name[value] = key
    
    def __eq__(self, other):
        if isinstance(other, int):
            return self.value == other
        return self is other

# Use appropriate Enum class based on environment
Enum = SimpleEnum if is_pyscript else Enum

class CoordType(Enum):
    Joint = 0
    World = 1

# TODO: Move this to a class, and init with the address of the server.
server = "http://127.0.0.1:5000"

def u16_to_str(val):
    return f"{val:#0{6}X}"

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

async def pyscript_validate_http_response(response):
    # For PyScript fetch API, response is different from requests
    if not response.ok:
        status_code = response.status
        status_messages = {
            404: "Resource not found.",
            400: "Bad request, please check your input.",
            401: "Unauthorized access.",
            403: "Access forbidden.",
        }
        
        if status_code in status_messages:
            raise ValueError(status_messages[status_code])
        elif status_code >= 405:
            msg = f"Request error. (Status code: {status_code})"
            raise ValueError(msg)
        elif status_code >= 500:
            msg = f"Server error, please try again later. (Status code: {status_code})"
            raise ValueError(msg)
    
    # NOTE: this does NOT need to be awaited.
    content_type = response.headers.get('Content-Type', '')

    if content_type == 'None':
        return None
    elif content_type == 'application/json':
        return await response.json()
    else:
        return await response.text()

async def async_post(url, json_data=None):
    if json_data is None:
        response = await fetch(url, method="POST")
    else:
        response = await fetch(url, method="POST", body=json.dumps(json_data), headers={"Content-Type": "application/json"})
    json_res = await pyscript_validate_http_response(response)

    return json_res

async def async_get(url):
    response = await fetch(url)
    json_res = await pyscript_validate_http_response(response)
    return json_res

async def async_req_and_poll_rsp(path, payload = {}):
    payload["rslt"] = 0xFFFF
    payload["done"] = False

    server_path = server + path
    if not payload:
        post_res = await async_post(server_path)
    else:
        post_res = await async_post(server_path, payload)

    while True:
        print("Waiting for response: ", post_res)
        response = await async_get(server_path)
        if response["done"]:
            return response
        await time.sleep(0.1)  # Note: In PyScript, time.sleep might need to be awaited

def req_and_poll_rsp(path, payload = {}):
    if is_pyscript:
        # In PyScript, we need to use the async version
        # This is a simplified approach - in practice, you'd need proper async handling
        import asyncio
        return asyncio.ensure_future(async_req_and_poll_rsp(path, payload))
    else:
        # Regular Python environment
        payload["rslt"] = 0xFFFF
        payload["done"] = False

        server_path = server + path
        if payload == {}:
            requests.post(server_path)
        else:
            requests.post(server_path, json=payload)

        while True:
            time.sleep(0.1)
            response = validate_http_response(requests.get(server_path))
            print(path, response)  # Debug output
            if response["done"]:
                return response

######################################################################################################

async def async_get_config():
    response = await fetch(server + "/get_config")
    return await response.json()

async def async_set_config(config):
    await fetch(server + "/set_config", method="POST", body=json.dumps(config), headers={"Content-Type": "application/json"})

def get_config():
    if is_pyscript:
        import asyncio
        return asyncio.ensure_future(async_get_config())
    else:
        response = requests.get(server + "/get_config")
        return json.loads(response.content)

def set_config(config):
    if is_pyscript:
        import asyncio
        return asyncio.ensure_future(async_set_config(config))
    else:
        requests.post(server + "/set_config", json=config)

######################################################################################################

def init_network():
    req_and_poll_rsp("/init_network")

async def async_init_network():
    await async_req_and_poll_rsp("/init_network")

def init_axes():
    req_and_poll_rsp("/init_axes")

def req_preop():
    req_and_poll_rsp("/req_preop")

def req_op():
    req_and_poll_rsp("/req_op")

def get_number_of_slaves():
    rsp = req_and_poll_rsp("/get_number_of_slaves")
    return rsp["num_slaves"]

def get_interfaces():
    rsp = req_and_poll_rsp("/get_interfaces")
    return rsp["interfaces"]

def set_cia402_op_mode(slv_idx, op_mode):
    cmd = {}
    cmd["slv_idx"] = slv_idx
    cmd["op_mode"] = op_mode
    req_and_poll_rsp("/set_cia402_op_mode", cmd)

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

######################################################################################################

def axis_servo_on(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_servo_on", cmd)

def axis_servo_off(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_servo_off", cmd)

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

def axis_get_curr_pos(axs_idx):
    cmd = {}
    cmd["axs_idx"]  = axs_idx
    cmd["curr_pos"] = 0
    rsp = req_and_poll_rsp("/axis_get_curr_pos", cmd)
    return rsp["curr_pos"]

def axis_wait_motion_done(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    req_and_poll_rsp("/axis_wait_motion_done", cmd)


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

######################################################################################################

def conv_set_spd(cnv_idx, cnv_spd):
    cmd = {}
    cmd["cnv_idx"] = cnv_idx
    cmd["cnv_spd"] = cnv_spd
    req_and_poll_rsp("/conv_set_spd", cmd)

######################################################################################################

def group_servo_on(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_servo_on", cmd)

def group_servo_off(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_servo_off", cmd)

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

def group_get_bgn_pos(grp_idx, coord_type):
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

def group_get_curr_pos(grp_idx):
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["joint_pos"]  = []
    cmd["world_pos"]  = []
    rsp = req_and_poll_rsp("/group_get_curr_pos", cmd)
    return (rsp["joint_pos"], rsp["world_pos"])

def group_quick_stop(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_quick_stop", cmd)

def group_get_alarms(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["alarms"]  = []
    rsp = req_and_poll_rsp("/group_get_alarms", cmd)
    return rsp["alarms"]

def group_clear_alarms(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_clear_alarms", cmd)

def group_zero(grp_idx):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    req_and_poll_rsp("/group_zero", cmd)