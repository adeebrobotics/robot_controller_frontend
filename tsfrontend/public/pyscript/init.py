from pyscript import fetch
from arc import *

from pyscript import document
from pyscript import when, display
# config = await get_config()
# set_config(config)

running = False
init_done = False
print("init.py loaded")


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

#TODO: remove/change this test
# @when("click", "#stop_button")
# def stop_script():
#     print("stop_script called...")
#     global running
#     running = False

async def run_init_routines():
    print("run_init_routines...")

    await init_network()
    # req_op, init_axes not implemented in server
    await req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    await init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid

    CIA402_MODE_OF_OP_CSP = 8

    # place all slaves in CSP mode
    num_slaves = await get_number_of_slaves()
    for slv_idx in range(num_slaves):
        await set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP)

    global init_done
    init_done = True

async def run_default():
    if not init_done:
        run_init_routines()

    global running
    running = True
    home_joint_pos = [0, 0, 0, 0]

    labels = ["A", "D", "E", "E", "B"]
    dist_bet_labels = 55.0
    label_disp_bgn_pos  = [-200.0, -110.0, 750.0, pi/2] # if the label rz pos is zero, the letters will be written oriented to be read along the x axis, but we want to write them along the y axis! so + 90 degrees!
    conv_drop_off = [100.0, -300.0, 780.0, 0.0]

    SO2_BIT_OFF_DIGI_OUT_VAC_GEN = 18
    SO3_BIT_OFF_DIGI_OUT_VAC_REL = 19

    ###############################################################

    grp_idx = 0
    cnv_idx = 0
    prt_idx = 0
    conv_axs_idx = 4

    ###############################################################
    # group vel, acc, jrk, as % of max val
    prcn = 50

    # conveyor speed, 3x prcn is usually a ballanced robot/conveyor speed
    cnv_spd = 15.0 # [mm/s]
    ###############################################################

    await group_servo_on(grp_idx)
    await axis_servo_on(conv_axs_idx)
    time.sleep(1) # wait for servo on and brake release relays

    cnv_mm_per_axis_rad = 60.0 # [mm/rad], this is a constant and it is basically the conveyor roller radius in mm
    cnv_spd_rad_per_sec = cnv_spd/cnv_mm_per_axis_rad # [rad/s]


    # start conveyor motion
    await axis_move_vel_def(conv_axs_idx, cnv_spd_rad_per_sec, prcn) # [rad/s] bec axis configured as revolute axis and not as a linear axis
    #set_conv_spd(cnv_idx, cnv_spd) # [mm/s]


    # start from home pos
    await group_move_pos_def(grp_idx, home_joint_pos, CoordType.Joint, prcn)
    await group_wait_motion_done(grp_idx)
    time.sleep(1)

    while running:
        ############################################################################################################################
        ###############################################  Conveyor to table   #######################################################
        ############################################################################################################################
        for i in range(len(labels)):

            curr_label_disp_pos = label_disp_bgn_pos
            curr_label_disp_pos[1] += dist_bet_labels*i # increment y according to label index

            # pickup from conveyor
            #####################################################################################################################################
            if await group_conv_intercept_def(grp_idx, cnv_idx, prt_idx, labels[i], curr_label_disp_pos[3], prcn): # this automatically rotates the end effector by half the amount the part needs to rotate by in the neg dir
                await group_conv_descend_def(grp_idx, cnv_idx, prcn)

                await group_wait_motion_done(grp_idx)
                await coe_wr_u32(0, 0x60FE, 1, 1 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # bgn vaccume generation, SO2 pin 23+  pin 24-
                await group_conv_track_def(grp_idx, cnv_idx, prcn)

                await group_conv_ascend_def(grp_idx, cnv_idx, prcn)

                # dropoff onto table
                ####################################################################################################################################/

                # after a pickup or intercept conveyor move, the next move shall flip the sign of the rz value, to finish the placement, so the end effector doesn't need to rotate more than +/- 90 degrees
                end_angle_list = await get_group_bgn_pos(grp_idx, CoordType.World)
                end_angle = end_angle_list[3]
                curr_label_disp_pos[3] = end_angle

                await group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

                curr_label_disp_pos[2] += get_table_z_decend_accend(i) # z decend down
                group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

                await group_wait_motion_done(grp_idx)
                await coe_wr_u32(0, 0x60FE, 1, 0 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # end vaccume generation
                await coe_wr_u32(0, 0x60FE, 1, 1 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # bgn vaccume release, SO3 pin 25+  pin 26-
                time.sleep(0.3)
                await coe_wr_u32(0, 0x60FE, 1, 0 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # end vaccume release

                curr_label_disp_pos[2] -= get_table_z_decend_accend(i)
                await group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType.World, prcn)
            else:
                print("conv intercept failed, label: {:} not found", labels[i])

        await group_wait_motion_done(grp_idx)

        ############################################################################################################################
        ###############################################  Table to conveyor   #######################################################
        ############################################################################################################################
        for i in range(len(labels)):

            # pickup from table
            ############################################################################################################################
            curr_label_disp_pos = label_disp_bgn_pos
            curr_label_disp_pos[1] += dist_bet_labels*i # increment y according to label index
            await group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

            curr_label_disp_pos[2] += get_table_z_decend_accend(i) # z decend down
            await group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

            await group_wait_motion_done(grp_idx)
            await coe_wr_u32(0, 0x60FE, 1, 1 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # bgn vaccume generation, SO2 pin 23+  pin 24-
            time.sleep(0.3)

            curr_label_disp_pos[2] -= get_table_z_decend_accend(i)
            await group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType.World, prcn)

            # drop off onto conveyor
            #############################################################################################################################
            
            conv_drop_off[3] = random.uniform(-pi/2, pi/2) # use a random oreintation during drop of
            await group_move_pos_def(grp_idx, conv_drop_off, CoordType.World, prcn)
            await group_conv_descend_def(grp_idx, cnv_idx, prcn)

            await group_wait_motion_done(grp_idx)
            await coe_wr_u32(0, 0x60FE, 1, 0 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # end vaccume generation
            await coe_wr_u32(0, 0x60FE, 1, 1 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # bgn vaccume release, SO3 pin 25+  pin 26-
            await group_conv_track_def(grp_idx, cnv_idx, prcn)
            await coe_wr_u32(0, 0x60FE, 1, 0 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # end vaccume release

            await group_conv_ascend_def(grp_idx, cnv_idx, prcn)
        
        # end at home pos
        await group_move_pos_def(grp_idx, home_joint_pos, CoordType.Joint, prcn)
        await group_wait_motion_done(grp_idx)
        time.sleep(1)
