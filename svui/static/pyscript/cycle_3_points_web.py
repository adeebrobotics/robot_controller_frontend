import time
from init import check_running, custom_print
from arc_web import *

async def main():
    await init_controller()

    # Define 3 points in World coordinates [x, y, z, rz]
    point1 = [100, 0, 500, 0]
    point2 = [0, 100, 500, 0]
    point3 = [-100, 0, 500, 0]
    
    prcn = 100  # group vel, acc, jrk, as % of max val

    # set move profile speeds
    resp = await group_set_spd_prcn(prcn)

    # servo on
    resp = await group_servo_on()

    # start from home pos
    resp = await group_move_home()
    resp = await group_motion_done_wait()

    async def run_cycle():
        # Move to point 1
        resp = await group_move_pos(point1, "World")
        resp = await group_motion_done_wait()
        
        # Move to point 2
        resp = await group_move_pos(point2, "World")
        resp = await group_motion_done_wait()
        
        # Move to point 3
        resp = await group_move_pos(point3, "World")
        resp = await group_motion_done_wait()

    while 1:
        await run_cycle()
        if not check_running():
            break
        time.sleep(0.5)

try:
    await main()
except Exception as e:
    custom_print("ERROR: Error running script:", str(e))

