import random
import time
from init import check_running, custom_print
from arc_web import *

async def main():
    await init_controller()

    labels       = ["A", "", "E", "E", "B"]
    conv_axs_idx = 4
    prcn         = 100    # group vel, acc, jrk, as % of max val
    cnv_spd      = 30     # [mm/s] conveyor speed

    # set move profile speeds
    resp = await group_set_spd_prcn(prcn)
    resp = await axis_set_spd_prcn(prcn, conv_axs_idx)

    # servo on
    resp = await group_servo_on()
    resp = await axis_servo_on(conv_axs_idx)

    # start conveyor motion
    resp = await axis_move_vel(cnv_spd, conv_axs_idx) # [mm/s] bec axis configured as linear axis
    resp = await conv_set_spd(cnv_spd)                # [mm/s]

    # start from home pos
    resp = await group_move_home()
    resp = await group_motion_done_wait()

    async def run_cycle():
        pos_response = await group_get_curr_pos()

        for i_idx in range(len(labels)):
            resp = await group_conv_to_cont_cyc(labels[i_idx])

        for i_idx in range(len(labels)):
            resp = await group_cont_to_conv_idx_drop_rz_cyc(i_idx, 0, 0, random.uniform(-180, 180)) # use a random oreintation for conveyor drop_rz, note this is in the group frame

    while 1:
        await run_cycle()
        if not check_running():
            break
        await time.sleep(1)

# Run the main function
custom_print("running ", check_running())

try:
    await main()
except Exception as e:
    custom_print("ERROR: Error running script:", str(e))
