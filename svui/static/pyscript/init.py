#import json
import time
from math import pi
import random
from pyscript import window

from arc import *

DEG_PER_RAD = 180/pi

init_done = False

def check_running():
    return not window.stop_flag

# Override the built-in print function to send messages to parent
import builtins
original_print = builtins.print

def custom_print(*args, **kwargs):
    # Convert all arguments to strings and join them
    output = " ".join(str(arg) for arg in args)
    
    # Send to parent window
    window.parent.postMessage({
        'type': 'pyscript-output',
        'content': output + '\n'  # Add newline for each print
    }, '*')
    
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

def group_conv_intercept_prcn_retry(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn):

    for i in range(30):
        rsp = group_conv_intercept_prcn(grp_idx, cnv_idx, prt_idx, label, drop_rz, prcn)
        if rsp["rslt"] == 0:
            return True
    return False

async def run_init_routines():
    print("run_init_routines...")
        
    init_network()
    req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid

    CIA402_MODE_OF_OP_CSP = 8

    # place all slaves in CSP mode
    # num_slaves = await get_number_of_slaves()
    # for slv_idx in range(num_slaves):
    #     await set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP)
    global init_done
    init_done = True

    return True

async def run_default():
    global init_done
    if not init_done:
        run_init_routines()

    home_joint_pos = [0, 0, 0, 0]

    labels = ["A", "", "E", "E", "B"]
    dist_bet_labels = 65.0

    # lable drop off rz onto the table is 90 degrees since text direction is +90 degrees relative to robot positive x axis,
    # however lable pickup rz from the table is always zero, i.e we don't want the robot to be picking up the letters
    # at an angle since it drops them off onto the conveyor later on in a random rz
    label_disp_bgn_pos  = [-200.0, -110.0, 797.5, 90.0]
    conv_drop_off        = [100.0, -300.0, 785.0, 0.0]
    subsequent_move_table_drop_rz = label_disp_bgn_pos[3]

    SO2_BIT_OFF_DIGI_OUT_VAC_GEN = 18
    SO3_BIT_OFF_DIGI_OUT_VAC_REL = 19

    ###############################################################

    grp_idx = 0
    cnv_idx = 0
    prt_idx = 0
    conv_axs_idx = 4

    ###############################################################
    # group vel, acc, jrk, as % of max val
    prcn = 120

    # conveyor speed, 3x prcn is usually a ballanced robot/conveyor speed
    cnv_spd = 60.0 # [mm/s]
    ###############################################################

    group_servo_on(grp_idx)
    axis_servo_on(conv_axs_idx)
    time.sleep(0.25) # wait for servo on and brake release relays

    cnv_mm_per_axis_rad = 60.0 # [mm/rad], this is a constant and it is basically the conveyor roller radius in mm
    cnv_spd_rad_per_sec = cnv_spd/cnv_mm_per_axis_rad     # [rad/s]
    cnv_spd_deg_per_sec = cnv_spd_rad_per_sec*DEG_PER_RAD # [deg/s]


    # start conveyor motion
    axis_move_vel_prcn(conv_axs_idx, cnv_spd_deg_per_sec, prcn) # [deg/s] bec axis configured as revolute axis and not as a linear axis
    #conv_set_spd(cnv_idx, cnv_spd) # [mm/s]


    # start from home pos
    group_move_pos_prcn(grp_idx, home_joint_pos, CoordType.Joint, prcn)
    group_wait_motion_done(grp_idx)

    while check_running():
        ############################################################################################################################
        ###############################################  Conveyor to table   #######################################################
        ############################################################################################################################
        for i in range(len(labels)):

            curr_label_disp_pos = label_disp_bgn_pos.copy()
            curr_label_disp_pos[1] += dist_bet_labels*i # increment y according to label index
            curr_label_disp_pos[3] = 90

            # pickup from conveyor
            #####################################################################################################################################
            # the table drop rz value is the subsequent group move part rz drop angle, since the text is written orthogonal to the x axis of 
            # the robot, it is 90 degrees
            # api below finds the part orientation on the conveyor and subtracts from it the table_drop_rz value, then divides it by half and flips its sign
            # to get the orientation of the end effect of the robot during the pickup phase, the subsequent group move drop of api needs to flip the sign again to
            # complete the placement, this allows the end effector to not have to rotate by more than +/- 90 degrees due to the presense of the vaccume hose
            if group_conv_intercept_prcn_retry(grp_idx, cnv_idx, prt_idx, labels[i], subsequent_move_table_drop_rz, prcn):
                group_conv_descend_prcn(grp_idx, cnv_idx, prcn)

                group_wait_motion_done(grp_idx)
                coe_wr_u32(0, 0x60FE, 1, 1 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # bgn vaccume generation, SO2 pin 23+  pin 24-
                group_conv_track_prcn(grp_idx, cnv_idx, prcn)

                group_conv_ascend_prcn(grp_idx, cnv_idx, prcn)

                # dropoff onto table
                ####################################################################################################################################/

                # after a pickup or intercept conveyor move, the next move shall flip the sign of the rz value, to finish the placement, so the end effector doesn't need to rotate more than +/- 90 degrees
                end_angle = -group_get_bgn_pos(grp_idx, CoordType.World)[3]
                curr_label_disp_pos[3] = end_angle

                group_move_pos_prcn(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

                curr_label_disp_pos[2] += get_table_z_decend_accend(i) # z decend down
                group_move_pos_prcn(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

                group_wait_motion_done(grp_idx)
                coe_wr_u32(0, 0x60FE, 1, 0 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # end vaccume generation
                coe_wr_u32(0, 0x60FE, 1, 1 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # bgn vaccume release, SO3 pin 25+  pin 26-
                time.sleep(0.1)
                coe_wr_u32(0, 0x60FE, 1, 0 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # end vaccume release

                curr_label_disp_pos[2] -= get_table_z_decend_accend(i)
                group_move_pos_prcn(grp_idx, curr_label_disp_pos, CoordType.World, prcn)
            else:
                print("conv intercept failed, label: " + labels[i] + " not found")

        group_wait_motion_done(grp_idx)
        time.sleep(0.5)

        ############################################################################################################################
        ###############################################  Table to conveyor   #######################################################
        ############################################################################################################################
        for i in range(len(labels)):

            # pickup from table
            ############################################################################################################################
            curr_label_disp_pos = label_disp_bgn_pos.copy()
            curr_label_disp_pos[1] += dist_bet_labels*i # increment y according to label index
            curr_label_disp_pos[3] = 0                  # during pickup, we always want the robot to be at zero rz
            group_move_pos_prcn(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

            curr_label_disp_pos[2] += get_table_z_decend_accend(i) # z decend down
            group_move_pos_prcn(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

            group_wait_motion_done(grp_idx)
            coe_wr_u32(0, 0x60FE, 1, 1 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # bgn vaccume generation, SO2 pin 23+  pin 24-
            time.sleep(0.1)

            curr_label_disp_pos[2] -= get_table_z_decend_accend(i)
            group_move_pos_prcn(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

            # drop off onto conveyor
            #############################################################################################################################
            
            conv_drop_off[3] = random.uniform(-90.0, 90.0) # use a random oreintation during drop of
            group_move_pos_prcn(grp_idx, conv_drop_off, CoordType.World, prcn)
            group_conv_descend_prcn(grp_idx, cnv_idx, prcn)

            group_wait_motion_done(grp_idx)
            coe_wr_u32(0, 0x60FE, 1, 0 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # end vaccume generation
            coe_wr_u32(0, 0x60FE, 1, 1 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # bgn vaccume release, SO3 pin 25+  pin 26-
            group_conv_track_prcn(grp_idx, cnv_idx, prcn)
            coe_wr_u32(0, 0x60FE, 1, 0 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # end vaccume release

            group_conv_ascend_prcn(grp_idx, cnv_idx, prcn)