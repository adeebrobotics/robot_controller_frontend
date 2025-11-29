import json
import time
from math import pi
import random
import js
from SERVER import SERVER_URL

DEG_PER_RAD = 180/pi
server = SERVER_URL
init_done = False

def check_running():
    return not js.globalThis.stop_flag

# Override the built-in print function to send messages to parent
import builtins
original_print = builtins.print

# Store session ID globally in PyScript
session_id = None

def custom_print(*args, **kwargs):
    # Convert all arguments to strings and join them
    output = " ".join(str(arg) for arg in args)
    
    # Send to parent window using js.parent.postMessage (PyScript recommended way)
    # Reference: https://docs.pyscript.net/2025.3.1/user-guide/dom/
    try:
        original_print("Sending message to parent window")
        original_print(js.parent)
        # js.parent.postMessage({
        #     'type': 'pyscript-output',
        #     'content': output + '\n'  # Add newline for each print
        # }, '*')
    except:
        # Fallback if parent is not available (e.g., not in iframe)
        original_print("Error: parent window not available")
        pass
    
    # Also call the original print for local display
    original_print(*args, **kwargs)

# Replace the built-in print with our custom version
builtins.print = custom_print

# config = get_config()
# config = {"server": {"ip": [127, 0, 0, 1], "port": 5000}, "ethernet": {"prioritize_usr_space_eth_drv": True}, "ethercat": {"esi_file_path": "ESI/", "prioritize_esi_config": True, "cycle_time": 3000, "shift_time": 30, "rx_frame_timeout": 750}, "axes": [{"enco_offst": 350343, "enco_resol": None, "gear_ratio": 50.0, "network_idx": 0, "linear": None, "min_pos": -45.0, "max_pos": 90.0}, {"enco_offst": 1058865, "enco_resol": None, "gear_ratio": 50.0, "network_idx": None, "linear": None, "min_pos": -45.0, "max_pos": 90.0}, {"enco_offst": 176436, "enco_resol": None, "gear_ratio": 50.0, "network_idx": None, "linear": None, "min_pos": -45.0, "max_pos": 90.0}, {"enco_offst": -614912, "enco_resol": None, "gear_ratio": 10.0, "network_idx": None, "linear": None, "min_pos": -91.0, "max_pos": 91.0}, {"enco_offst": 0, "enco_resol": None, "gear_ratio": -10.0, "network_idx": None, "linear": None, "min_pos": None, "max_pos": None}], "groups": [{"axs_idx_vec": [0, 1, 2, 3], "pos": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0], "blending": None, "group_type": {"Delta": {"base_radius": 255.0, "base_offset": 60.0, "upper_arm_length": 416.92325433, "lower_arm_length": 808.0, "platform_offset": 69.5, "platform_radius": 76.0, "motor_angles": [0.0, 120.0, 240.0], "upper_arm_mass": 3.09, "lower_arm_mass": 0.815, "lower_plate_mass": 0.828, "upper_arm_cm_radius": 135.66, "upper_arm_cm_inertia": 88819.45}}, "world_limits_type": {"CylindricalZ": {"z_min": 669.5, "z_max": 829.0, "r_xy_max": 420.0}}}, {"axs_idx_vec": [0, 1, 2, 3], "pos": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0], "blending": None, "group_type": {"Gantry": {}}, "world_limits_type": None}], "cameras": [{"id": "Basler-23095347", "exposure_time": 50000.0, "pixel_size": 3.45, "focal_length": 3.5, "pos": [56.0, 240.0, 100.0, 0.0, 0.0, 179.75000000000003], "fixed_image_path": "demo_stand_test_img.png"}], "conveyors": [{"width": 300.0, "length": 1080.0, "cam_idx_vec": [0], "pos": [281.0, -547.0, 823.5, 0.0, 0.0, 90.0], "descend_dist": 30.0, "end_eff_delay": 0.1}], "parts": [{"width": 50.0, "length": 80.0, "height": 3.0, "mass": 0.1, "inertia_zz": 1.0, "label": "alphabetic", "max_linear_error": 15.0}]}
# print(get_config()["groups"][0]["group_type"]['Delta']['upper_arm_length'])
# set_config(config)

def get_table_z_decend_accend(i):
    return 30.0 + i*0.13

