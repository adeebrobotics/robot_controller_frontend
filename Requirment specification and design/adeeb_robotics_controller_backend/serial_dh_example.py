import time
from math import pi
import random

from arc import *

init_network()
req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid


joint_pos_a = [0, 90, 0,   0, 90,  0, 0]
joint_pos_b = [0,  0, 0, -90,  0, 90, 0]

world_pos_a = [500,  400, 200,  180, 0,  120]
world_pos_b = [500, -400, 200, -150, 0, -120]

grp_idx = 0
prcn = 30

group_servo_on(grp_idx)
group_move_pos_prcn(grp_idx, joint_pos_a, CoordType.Joint, prcn)
group_move_pos_prcn(grp_idx, joint_pos_b, CoordType.Joint, prcn)
group_move_pos_prcn(grp_idx, world_pos_a, CoordType.World, prcn)
group_move_pos_prcn(grp_idx, world_pos_b, CoordType.World, prcn)
group_wait_motion_done(grp_idx)