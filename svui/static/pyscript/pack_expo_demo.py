import random
from arc import *

init_controller()

labels       = ["A", "", "E", "E", "B"]
conv_axs_idx = 4
prcn         = 100    # group vel, acc, jrk, as % of max val
cnv_spd      = 30     # [mm/s] conveyor speed

# set move profile speeds
resp = group_set_spd_prcn(prcn)
print('group_set_spd_prcn', resp)
resp = axis_set_spd_prcn(prcn, conv_axs_idx)
print('axis_set_spd_prcn', resp)

# servo on
resp = group_servo_on()
print('group_servo_on', resp)
resp = axis_servo_on(conv_axs_idx)
print('axis_servo_on', resp)

# start conveyor motion
resp = axis_move_vel(cnv_spd, conv_axs_idx) # [mm/s] bec axis configured as linear axis
print('axis_move_vel', resp)
resp = conv_set_spd(cnv_spd)                # [mm/s]
print('conv_set_spd', resp)

# start from home pos
resp = group_move_home()
print('group_move_home', resp)
resp = group_motion_done_wait()
print('group_motion_done_wait', resp)

while 1:
    for i_idx in range(len(labels)):
        resp = group_conv_to_cont_cyc(labels[i_idx])
        print('group_conv_to_cont_cyc', resp)

    for i_idx in range(len(labels)):
        resp = group_cont_to_conv_idx_drop_rz_cyc(i_idx, 0, 0, random.uniform(-180, 180)) # use a random oreintation for conveyor drop_rz, note this is in the group frame
        print('group_cont_to_conv_idx_drop_rz_cyc', resp)