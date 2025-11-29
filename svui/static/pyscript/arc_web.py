import json
import time
import random
from math import pi
from pyscript import fetch
from js import setTimeout, Promise
# from init import custom_print 

from init import server, session_id

# Helper function for async sleep in PyScript
async def async_sleep(seconds):
    """Async sleep using JavaScript setTimeout via js module"""
    await Promise.new(lambda resolve, reject: setTimeout(resolve, int(seconds * 1000)))

# Cache for instant queries with timestamps
instant_query_cache = {}
CACHE_EXPIRY_MS = 5000  # 5 seconds cache expiry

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

async def make_api_request(endpoint, method='GET', data=None):
    global session_id
    try:
        headers = {
            'x-client-type': 'pyscript',
            'Content-Type': 'application/json'
        }
    
        # Include session ID if we have one
        if session_id:
            headers['x-client-session-id'] = session_id
        
        if method == 'GET':
            response = await fetch(f'{server}/api/{endpoint}', method=method, headers=headers)
        else:
            # Use the correct PyScript fetch API format
            if data is None or data == '' or data == '{}':
                data = {}
            # Don't add rslt/done here - let req_and_poll_rsp handle it for polling endpoints
            response = await fetch(f'{server}/api/{endpoint}', method=method, body=json.dumps(data), headers=headers)
        
        # Store session ID from response for future requests
        if 'x-session-id' in response.headers:
            session_id = response.headers['x-session-id']
        
        # Validate and parse the response
        json_res = await pyscript_validate_http_response(response)
        return json_res
    except Exception as e:
        custom_print("ERROR: make_api_request failed: " + str(e))
        return None

async def req_and_poll_rsp(endpoint, data=None, max_attempts=300, wait_time_ms=1000):
    """
    Implements POST-GET polling pattern for endpoints that require async completion.
    
    Pattern:
    1. POST to /api/{endpoint} with cmd_idx, rslt=0xFFFF, done=False
    2. Poll GET /api/{endpoint}/{cmd_idx} until done=True or error
    
    Args:
        endpoint: API endpoint name (e.g., "init_network", "axis_servo_on")
        data: Dictionary with endpoint-specific data (will be merged with cmd_idx, rslt, done)
        max_attempts: Maximum number of polling attempts (default 300 = 30 seconds at 100ms)
        wait_time_ms: Milliseconds to wait between polls (default 100ms)
    
    Returns:
        Response dictionary with done=True when complete, or None on error
    """
    global session_id
    try:
        # Prepare data dict
        if data is None:
            data = {}
        
        # Generate cmd_idx for this operation
        cmd_idx = random.randint(0, 2**31 - 1)
        
        # Add required fields for POST request
        post_data = {
            'cmd_idx': cmd_idx,
            'rslt': 0xFFFF,
            'done': False
        }
        post_data.update(data)
        
        # Send initial POST request
        headers = {
            'x-client-type': 'pyscript',
            'Content-Type': 'application/json'
        }
        if session_id:
            headers['x-client-session-id'] = session_id
        
        post_response = await fetch(
            f'{server}/api/{endpoint}',
            method='POST',
            body=json.dumps(post_data),
            headers=headers
        )
        # Store session ID from response
        if 'x-session-id' in post_response.headers:
            session_id = post_response.headers['x-session-id']
        
        # Validate POST response
        post_result = await pyscript_validate_http_response(post_response)
        if post_result is None:
            custom_print(f"ERROR: POST request to {endpoint} failed")
            return None
        
        # Poll with GET using cmd_idx until completion
        attempts = 0
        while attempts < max_attempts:
            await async_sleep(wait_time_ms / 1000.0)  # Convert ms to seconds
            
            # Poll GET endpoint with cmd_idx
            poll_headers = {
                'x-client-type': 'pyscript'
            }
            if session_id:
                poll_headers['x-client-session-id'] = session_id
            
            get_response = await fetch(
                f'{server}/api/{endpoint}/{cmd_idx}',
                method='GET',
                headers=poll_headers
            )
            
            # Store session ID from response
            if 'x-session-id' in get_response.headers:
                session_id = get_response.headers['x-session-id']
            
            # Validate and parse GET response
            get_result = await pyscript_validate_http_response(get_response)
            if get_result is None:
                attempts += 1
                continue
            
            # Check if operation is done
            if get_result.get('done', False):
                return get_result
            
            # Check for error (rslt != 0)
            if get_result.get('rslt', 0) != 0:
                return get_result
            
            attempts += 1
        
        # Timeout
        custom_print(f"ERROR: Polling timeout for {endpoint} after {max_attempts} attempts")
        return None
        
    except Exception as e:
        custom_print(f"ERROR: req_and_poll_rsp failed for {endpoint}: " + str(e))
        return None

async def cached_instant_query(cache_key, endpoint):
    """
    Helper function for cached instant queries
    Returns cached data if backend is busy, otherwise fetches fresh data
    """
    now = int(time.time() * 1000)  # Current time in milliseconds
    
    try:
        # Try to get fresh data from backend
        response = await make_api_request(endpoint, method="GET")
        
        if response:
            # Cache the successful response with timestamp
            instant_query_cache[cache_key] = {
                'data': response,
                'timestamp': now
            }
            
            # Add timestamp and stale flag to response
            if isinstance(response, dict):
                response['timestamp'] = now
                response['isStale'] = False
            
            return response
        else:
            # Backend returned error, try to return cached data
            return get_cached_data(cache_key, now)
            
    except Exception as error:
        # Backend is busy or unreachable, try to return cached data
        return get_cached_data(cache_key, now)

def get_cached_data(cache_key, now):
    """Get cached data if available and not expired"""
    if cache_key in instant_query_cache:
        cached = instant_query_cache[cache_key]
        
        if (now - cached['timestamp']) < CACHE_EXPIRY_MS:
            # Return cached data with stale flag
            cached_data = cached['data'].copy() if isinstance(cached['data'], dict) else cached['data']
            
            if isinstance(cached_data, dict):
                cached_data['timestamp'] = cached['timestamp']
                cached_data['isStale'] = True
            
            return cached_data
    
    # No valid cache available
    raise Exception("Backend busy and no recent cache available")

# Import custom_print from init if available, otherwise use regular print
try:
    from init import custom_print
    custom_print = print
except ImportError:
    pass


class CoordType:
    Joint = 0
    World = 1

def u16_to_str(val):
    return f"{val:#0{6}X}"

######################################################################################################

# config will be loaded asynchronously when needed
config = {}

async def get_config():
    response = await make_api_request("get_config", method="GET")
    return response

async def set_config(config):
    # set_config is a direct POST endpoint (returns immediately, no polling needed)
    await make_api_request("set_config", method="POST", data=config)

######################################################################################################

async def init_network():
    response = await req_and_poll_rsp("init_network", {})
    return response

async def init_axes():
    response = await req_and_poll_rsp("init_axes", {})
    return response

async def req_preop():
    response = await req_and_poll_rsp("req_preop", {})
    return response

async def req_op():
    response = await req_and_poll_rsp("req_op", {})
    return response

async def get_number_of_slaves():
    response = await req_and_poll_rsp("get_number_of_slaves", {})
    return response

async def get_interfaces():
    response = await req_and_poll_rsp("get_interfaces", {})
    return response

async def set_cia402_op_mode(slv_idx, op_mode):
    cmd = {}
    cmd["slv_idx"] = slv_idx
    cmd["op_mode"] = op_mode
    response = await req_and_poll_rsp("set_cia402_op_mode", cmd)
    return response

async def coe_rd_u8(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0xFF
    response = await req_and_poll_rsp("coe_rd_u8", cmd)
    return response

async def coe_wr_u8(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    response = await req_and_poll_rsp("coe_wr_u8", cmd)
    return response

async def coe_rd_u16(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0xFFFF
    response = await req_and_poll_rsp("coe_rd_u16", cmd)
    return response

async def coe_wr_u16(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    response = await req_and_poll_rsp("coe_wr_u16", cmd)
    return response

async def coe_rd_u32(slv_idx, index, sub_index):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = 0xFFFFFFFF
    response = await req_and_poll_rsp("coe_rd_u32", cmd)
    return response

async def coe_wr_u32(slv_idx, index, sub_index, val):
    cmd = {}
    cmd["slv_idx"]   = slv_idx
    cmd["index"]     = index
    cmd["sub_index"] = sub_index
    cmd["val"]       = val
    response = await req_and_poll_rsp("coe_wr_u32", cmd)
    return response

######################################################################################################

async def axis_servo_on(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    response = await req_and_poll_rsp("axis_servo_on", cmd)
    return response

async def axis_servo_off(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    response = await req_and_poll_rsp("axis_servo_off", cmd)
    return response

async def axis_move_pos(end_pos, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_pos"] = end_pos
    response = await req_and_poll_rsp("axis_move_pos", cmd)
    return response

async def axis_move_vel(end_vel, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_vel"] = end_vel
    response = await req_and_poll_rsp("axis_move_vel", cmd)
    return response

async def axis_move_rel(rel_pos, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["rel_pos"] = rel_pos
    response = await req_and_poll_rsp("axis_move_rel", cmd)
    return response

async def axis_move_home(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    response = await req_and_poll_rsp("axis_move_home", cmd)
    return response

async def axis_get_curr_pos(axs_idx):
    # ✅ Use cached instant GET query - returns cached data if backend is busy
    cache_key = f"axis_pos_{axs_idx}"
    endpoint = f"axis_get_curr_pos_inst/{axs_idx}"
    return await cached_instant_query(cache_key, endpoint)

async def axis_write_dig_out(axs_idx, bit_off, val):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["bit_off"] = bit_off
    cmd["val"]     = val
    response = await req_and_poll_rsp("axis_write_dig_out", cmd)
    return response

async def axis_read_dig_in(axs_idx, bit_off):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["bit_off"] = bit_off
    cmd["val"]     = False
    response = await req_and_poll_rsp("axis_read_dig_in", cmd)
    return response

async def axis_motion_done(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["done"]    = False
    response = await req_and_poll_rsp("axis_motion_done", cmd)
    return response

async def axis_quick_stop(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    response = await req_and_poll_rsp("axis_quick_stop", cmd)
    return response

async def axis_get_alarms(axs_idx):
    # ✅ Use cached instant GET query - returns cached data if backend is busy
    cache_key = f"axis_alarms_{axs_idx}"
    endpoint = f"axis_get_alarms_inst/{axs_idx}"
    return await cached_instant_query(cache_key, endpoint)

async def axis_clear_alarms(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    response = await req_and_poll_rsp("axis_clear_alarms", cmd)
    return response

async def axis_zero(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    response = await req_and_poll_rsp("axis_zero", cmd)
    return response

async def axis_sleep(t_tot, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["t_tot"]   = t_tot
    response = await req_and_poll_rsp("axis_sleep", cmd)
    return response

async def axis_set_spd_prcn(prcn, axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("axis_set_spd_prcn", cmd)
    return response

async def axis_get_spd_prcn(axs_idx):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["prcn"]    = 0
    response = await req_and_poll_rsp("axis_get_spd_prcn", cmd)
    return response

async def axis_move_vel_prcn(end_vel, axs_idx, prcn):
    cmd = {}
    cmd["axs_idx"] = axs_idx
    cmd["end_vel"] = end_vel
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("axis_move_vel_prcn", cmd)
    return response

######################################################################################################

async def conv_set_spd(cnv_spd, cnv_idx = 0):
    cmd = {}
    cmd["cnv_idx"] = cnv_idx
    cmd["cnv_spd"] = cnv_spd
    response = await req_and_poll_rsp("conv_set_spd", cmd)
    return response

async def cont_set_empty(cnt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    response = await req_and_poll_rsp("cont_set_empty", cmd)
    return response

async def cont_set_full(cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    response = await req_and_poll_rsp("cont_set_full", cmd)
    return response

async def cont_not_empty(cnt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["not_empty"] = False
    response = await req_and_poll_rsp("cont_not_empty", cmd)
    return response

async def cont_not_full(cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["not_full"] = False
    response = await req_and_poll_rsp("cont_not_full", cmd)
    return response

async def clear_alarms():
    cmd = {}
    response = await req_and_poll_rsp("clear_alarms", cmd)
    return response

async def emergency_stop():
    cmd = {}
    response = await req_and_poll_rsp("emergency_stop", cmd)
    return response

######################################################################################################

async def group_servo_on(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_servo_on", cmd)
    return response

async def group_servo_off(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_servo_off", cmd)
    return response

async def group_move_pos(end_pos, coord_type, grp_idx = 0):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["end_pos"]    = end_pos
    cmd["coord_type"] = coord_type
    response = await req_and_poll_rsp("group_move_pos", cmd)
    return response

async def group_move_rel(rel_pos, coord_type, grp_idx = 0):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["rel_pos"]    = rel_pos
    cmd["coord_type"] = coord_type
    response = await req_and_poll_rsp("group_move_rel", cmd)
    return response

async def group_move_home(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_move_home", cmd)
    return response

async def group_write_dig_out(axs_idx, bit_off, val, grp_idx = 0):
    cmd = {}
    cmd["grp_idx"]  = grp_idx
    cmd["axs_idx"]  = axs_idx
    cmd["bit_off"]  = bit_off
    cmd["val"]      = val
    response = await req_and_poll_rsp("group_write_dig_out", cmd)
    return response

async def group_motion_done(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["done"]    = False
    cmd['val']     = False
    response = await req_and_poll_rsp("group_motion_done", cmd)
    return response

async def group_end_eff_engage(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_end_eff_engage", cmd)
    return response

async def group_end_eff_eject(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_end_eff_eject", cmd)
    return response

async def group_end_eff_clear(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_end_eff_clear", cmd)
    return response

#########################################################

async def group_conv_intercept_pickup(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, output_error = False):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["label"]   = label
    cmd["drop_rz"] = drop_rz
    response = await req_and_poll_rsp("group_conv_intercept_pickup", cmd)
    return response

async def group_conv_intercept_dropoff(grp_idx = 0, cnv_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    response = await req_and_poll_rsp("group_conv_intercept_dropoff", cmd)
    return response

async def group_conv_descend(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    response = await req_and_poll_rsp("group_conv_descend", cmd)
    return response

async def group_conv_track_pickup(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    response = await req_and_poll_rsp("group_conv_track_pickup", cmd)
    return response

async def group_conv_track_dropoff(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    response = await req_and_poll_rsp("group_conv_track_dropoff", cmd)
    return response

async def group_conv_ascend(grp_idx = 0, cnv_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    response = await req_and_poll_rsp("group_conv_ascend", cmd)
    return response

async def group_conv_pickup(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, output_error = False):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["label"]   = label
    cmd["drop_rz"] = drop_rz
    response = await req_and_poll_rsp("group_conv_pickup", cmd)
    return response

async def group_conv_dropoff(grp_idx = 0, cnv_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    response = await req_and_poll_rsp("group_conv_dropoff", cmd)
    return response

#########################################################

async def group_cont_intercept_dropoff(grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    response = await req_and_poll_rsp("group_cont_intercept_dropoff", cmd)
    return response

async def group_cont_intercept_pickup(drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    response = await req_and_poll_rsp("group_cont_intercept_pickup", cmd)
    return response

async def group_cont_intercept_pickup_idx(i_idx, j_idx, k_idx, drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    cmd["i_idx"]   = i_idx
    cmd["j_idx"]   = j_idx
    cmd["k_idx"]   = k_idx
    response = await req_and_poll_rsp("group_cont_intercept_pickup_idx", cmd)
    return response

async def group_cont_descend(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    response = await req_and_poll_rsp("group_cont_descend", cmd)
    return response

async def group_cont_track_dropoff(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    response = await req_and_poll_rsp("group_cont_track_dropoff", cmd)
    return response

async def group_cont_track_pickup(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    response = await req_and_poll_rsp("group_cont_track_pickup", cmd)
    return response

async def group_cont_ascend(grp_idx = 0, cnt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    response = await req_and_poll_rsp("group_cont_ascend", cmd)
    return response

async def group_cont_dropoff(grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    response = await req_and_poll_rsp("group_cont_dropoff", cmd)
    return response

async def group_cont_pickup(drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    response = await req_and_poll_rsp("group_cont_pickup", cmd)
    return response

async def group_cont_pickup_idx(i_idx, j_idx, k_idx, drop_rz = 0, grp_idx = 0, cnt_idx = 0, prt_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnt_idx"] = cnt_idx
    cmd["prt_idx"] = prt_idx
    cmd["drop_rz"] = drop_rz
    cmd["i_idx"]   = i_idx
    cmd["j_idx"]   = j_idx
    cmd["k_idx"]   = k_idx
    response = await req_and_poll_rsp("group_cont_pickup_idx", cmd)
    return response

#########################################################

async def group_get_bgn_pos(coord_type, grp_idx = 0):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["coord_type"] = coord_type
    cmd["bgn_pos"]    = []
    response = await req_and_poll_rsp("group_get_bgn_pos", cmd)
    return response

async def group_get_curr_pos(grp_idx = 0):
    # ✅ Use cached instant GET query - returns cached data if backend is busy
    cache_key = f"group_pos_{grp_idx}"
    endpoint = f"group_get_curr_pos_inst/{grp_idx}"
    return await cached_instant_query(cache_key, endpoint)

async def group_quick_stop(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_quick_stop", cmd)
    return response

async def group_get_alarms(grp_idx = 0):
    # ✅ Use cached instant GET query - returns cached data if backend is busy
    cache_key = f"group_alarms_{grp_idx}"
    endpoint = f"group_get_alarms_inst/{grp_idx}"
    return await cached_instant_query(cache_key, endpoint)

async def group_clear_alarms(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_clear_alarms", cmd)
    return response

async def group_zero(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    response = await req_and_poll_rsp("group_zero", cmd)
    return response

async def group_sleep(t_tot, grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["t_tot"] = t_tot
    response = await req_and_poll_rsp("group_sleep", cmd)
    return response

async def group_set_spd_prcn(prcn, grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("group_set_spd_prcn", cmd)
    return response

async def group_get_spd_prcn(grp_idx = 0):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["prcn"]    = 0
    response = await req_and_poll_rsp("group_get_spd_prcn", cmd)
    return response

async def group_move_pos_prcn(end_pos, coord_type, grp_idx = 0, prcn = 100):
    if coord_type == CoordType.Joint:
        coord_type = "Joint"
    
    if coord_type == CoordType.World:
        coord_type = "World"
    
    cmd = {}
    cmd["grp_idx"]    = grp_idx
    cmd["end_pos"]    = end_pos
    cmd["coord_type"] = coord_type
    cmd["prcn"]       = prcn
    response = await req_and_poll_rsp("group_move_pos_prcn", cmd)
    return response

async def group_wait_motion_done(grp_idx = 0):
    while 1:
        if await group_motion_done(grp_idx):
            return

async def group_conv_intercept_prcn(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prt_idx"] = prt_idx
    cmd["label"]   = label
    cmd["drop_rz"] = drop_rz
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("group_conv_intercept_prcn", cmd)
    return response

async def group_conv_descend_prcn(grp_idx = 0, cnv_idx = 0, prcn = 100):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("group_conv_descend_prcn", cmd)
    return response

async def group_conv_track_prcn(grp_idx = 0, cnv_idx = 0, prcn = 100):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("group_conv_track_prcn", cmd)
    return response

async def group_conv_ascend_prcn(grp_idx = 0, cnv_idx = 0, prcn = 100):
    cmd = {}
    cmd["grp_idx"] = grp_idx
    cmd["cnv_idx"] = cnv_idx
    cmd["prcn"]    = prcn
    response = await req_and_poll_rsp("group_conv_ascend_prcn", cmd)
    return response

#########################################################
#########################################################
#########################################################
# helper api's

async def init_controller():
    await init_network()
    await req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    await init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid
    global config
    config = await get_config()

async def axis_motion_done_wait(axs_idx):
    while 1:
        if await axis_motion_done(axs_idx):
            return

async def group_motion_done_wait(grp_idx = 0):
    while 1:
        if await group_motion_done(grp_idx):
            time.sleep(0.1)
            return

#########################################################

async def group_conv_intercept_pickup_timeout(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, timeout = 2):
    custom_print("group_conv_intercept_pickup_timeout", label, drop_rz, grp_idx, cnv_idx, prt_idx, timeout)
    t0 = time.time()
    while time.time() - t0 < timeout:
        rsp = await group_conv_intercept_pickup(label, drop_rz, grp_idx, cnv_idx, prt_idx)
        if rsp["rslt"] == 0:
            return True
    custom_print("conv intercept pickup failed, prt_idx: " + str(prt_idx) + ", with label: " + label + " not found")
    return False

async def group_conv_pickup_timeout(label = "", drop_rz = 0, grp_idx = 0, cnv_idx = 0, prt_idx = 0, timeout = 2):
    rslt = await group_conv_intercept_pickup_timeout(label, drop_rz, grp_idx, cnv_idx, prt_idx, timeout)
    if rslt:
        await group_conv_descend(grp_idx, cnv_idx)
        await group_conv_track_pickup(grp_idx, cnv_idx)
        await group_conv_ascend(grp_idx, cnv_idx)
    return rslt

#########################################################

async def conv_set_spd_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    cnv_idx = cycle_config["cnv_idx"]
    cnv_spd = cycle_config["cnv_spd"]

    if cnv_spd is not None: # this config item is optional
        await conv_set_spd(cnv_spd, cnv_idx)

#########################################################

async def group_set_spd_prcn_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    prcn    = cycle_config["prcn"]
    await group_set_spd_prcn(prcn, grp_idx)

async def group_servo_on_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    await group_servo_on(grp_idx)

async def group_move_home_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    await group_move_home(grp_idx)

async def cont_set_empty_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    await cont_set_empty(cnt_idx)

async def cont_set_full_cyc(cyc_idx = 0, prt_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]
    await cont_set_full(cnt_idx, prt_idx)

async def cont_not_full_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    return await cont_not_full(cnt_idx)

async def cont_not_empty_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    cnt_idx = cycle_config["cnt_idx"]
    return await cont_not_empty(cnt_idx)

async def group_motion_done_wait_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    await group_motion_done_wait(grp_idx)

# waits for a rising edge on the start signal
async def start_signal_wait_cyc(cyc_idx = 0):
    signal_config = config["cycles"][cyc_idx]["start_signal"]
    axs_idx = signal_config["axs_idx"]
    bit_off = signal_config["bit_off"]
    delay   = signal_config["delay"]

    while await axis_read_dig_in(axs_idx, bit_off):
        time.sleep(delay)

    while not await axis_read_dig_in(axs_idx, bit_off):
        time.sleep(delay)
    return

# generates a pulse output
async def done_signal_output_cyc(cyc_idx = 0):
    signal_config = config["cycles"][cyc_idx]["done_signal"]
    axs_idx = signal_config["axs_idx"]
    bit_off = signal_config["bit_off"]
    delay   = signal_config["delay"]

    await axis_write_dig_out(axs_idx, bit_off, True)
    await axis_sleep(delay, axs_idx)
    await axis_write_dig_out(axs_idx, bit_off, False)

async def group_conv_to_cont_cyc(label = "", cyc_idx = 0):
    custom_print("group_conv_to_cont_cyc", config)
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    cnv_idx = cycle_config["cnv_idx"]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]
    timeout = cycle_config["cnv_pickup_timeout"]

    rz_grp = config["groups"]    [grp_idx]["pos"][5]
    rz_cnt = config["containers"][cnt_idx]["pos"][5]

    drop_rz = rz_cnt - rz_grp
    custom_print("group_conv_to_cont_cyc", label, drop_rz, grp_idx, cnv_idx, cnt_idx, prt_idx, timeout)
    if await group_conv_pickup_timeout(label, drop_rz, grp_idx, cnv_idx, prt_idx, timeout):
        await group_cont_dropoff(grp_idx, cnt_idx, prt_idx)
        await group_motion_done_wait(grp_idx)

async def group_cont_to_conv_cyc(cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    cnv_idx = cycle_config["cnv_idx"]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]

    rz_grp = config["groups"]   [grp_idx]["pos"][5]
    rz_cnv = config["conveyors"][cnv_idx]["pos"][5]

    drop_rz = rz_cnv - rz_grp

    if await group_cont_pickup(drop_rz, grp_idx, cnt_idx, prt_idx):
        await group_conv_dropoff(grp_idx, cnv_idx, prt_idx)
        await group_motion_done_wait(grp_idx)

async def group_cont_to_conv_idx_drop_rz_cyc(i_idx, j_idx, k_idx, drop_rz = 0, cyc_idx = 0):
    cycle_config = config["cycles"][cyc_idx]
    grp_idx = cycle_config["grp_idx"]
    cnv_idx = cycle_config["cnv_idx"]
    cnt_idx = cycle_config["cnt_idx"]
    prt_idx = cycle_config["prt_idx"]

    if await group_cont_pickup_idx(i_idx, j_idx, k_idx, drop_rz, grp_idx, cnt_idx, prt_idx):
        await group_conv_dropoff(grp_idx, cnv_idx, prt_idx)
        await group_motion_done_wait(grp_idx)

#########################################################

async def autorun_cyc(cyc_idx = 0):

    cycle_type = config["cycles"][cyc_idx]["cycle_type"]

    await init_controller()

    await group_set_spd_prcn_cyc(cyc_idx)
    await group_servo_on_cyc(cyc_idx)
    await group_move_home_cyc(cyc_idx)
    await group_motion_done_wait_cyc(cyc_idx)

    await conv_set_spd_cyc(cyc_idx)

    while 1:
        if await start_signal_wait_cyc(cyc_idx):

            if cycle_type == "CnvToCnt":
                await cont_set_empty_cyc(cyc_idx)
                while await cont_not_full_cyc(cyc_idx):
                    await group_conv_to_cont_cyc("", cyc_idx)

            elif cycle_type == "CntToCnv":
                await cont_set_full_cyc(cyc_idx)
                while await cont_not_empty_cyc(cyc_idx):
                    await group_cont_to_conv_cyc(cyc_idx)

            await done_signal_output_cyc(cyc_idx)

#########################################################

ERROR_ALARM_OFFSET = 0x1000

JOINT_VEL_LIMITS_ERR = 0x100B
JOINT_VEL_LIMITS_ALM = JOINT_VEL_LIMITS_ERR + ERROR_ALARM_OFFSET