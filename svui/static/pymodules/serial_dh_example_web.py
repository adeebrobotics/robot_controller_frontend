from ar_web import *

await init_controller()

joint_pos_a = [0, 90, 0,   0, 90,  0, 0]
joint_pos_b = [0,  0, 0, -90,  0, 90, 0]

world_pos_a = [500,  400, 200,  180, 0,  120]
world_pos_b = [500, -400, 200, -150, 0, -120]

prcn = 100

await group_set_spd_prcn(prcn)
await group_servo_on()

await group_move_pos(joint_pos_a, CoordType.Joint)
await group_move_pos(joint_pos_b, CoordType.Joint)
await group_move_pos(world_pos_a, CoordType.World)
await group_move_pos(world_pos_b, CoordType.World)
await group_motion_done_wait()
