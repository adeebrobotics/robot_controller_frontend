import requests
import json
import time

server = "http:#127.0.0.1:5000"


def req_and_poll_res(path, payload = ""):

    if payload == "":
        requests.post(server + path)
    else:
        requests.post(server + path, json=json.loads(payload))

    while not (json.loads(requests.get(server + path).content)):
        time.sleep(0.1)


######################################################################################################

def init_network():
    req_and_poll_res("/init_network")

def init_axes():
    req_and_poll_res("/init_axes")

def req_preop():
    req_and_poll_res("/req_preop")

def req_op():
    req_and_poll_res("/req_op")

def axis_servo_on(axs_idx):
    req_and_poll_res("/axis_servo_on", str(axs_idx))

def axis_servo_off(axs_idx):
    req_and_poll_res("/axis_servo_off", str(axs_idx))

######################################################################################################

#requests.post(server + "/set_ecat_mode", json=json.loads('{ "mode":"op"}'))

response = requests.get(server + "/get_config")
#print(response.content)
response = requests.post(server + "/set_config", json=json.loads('''{"ethernet":{"prioritize_usr_space_eth_drv":true},"ethercat":{"esi_file_path":"ESI/","prioritize_esi_config":true,"cycle_time":4000,"shift_time":30},"axes":[{"enco_offst":0,"enco_resol":null,"gear_ratio":50.0,"network_idx":0,"linear":null,"min_pos":null,"max_pos":null},{"enco_offst":0,"enco_resol":null,"gear_ratio":50.0,"network_idx":null,"linear":null,"min_pos":null,"max_pos":null},{"enco_offst":0,"enco_resol":null,"gear_ratio":50.0,"network_idx":null,"linear":null,"min_pos":null,"max_pos":null},{"enco_offst":0,"enco_resol":null,"gear_ratio":10.0,"network_idx":null,"linear":null,"min_pos":null,"max_pos":null},{"enco_offst":0,"enco_resol":null,"gear_ratio":-10.0,"network_idx":null,"linear":null,"min_pos":null,"max_pos":null}],"groups":[{"axs_idx_vec":[0,1,2,3],"joint_pos_min_vec":[-45.0,-45.0,-45.0,-91.0],"joint_pos_max_vec":[90.0,90.0,90.0,91.0],"pos":[0.0,0.0,0.0,0.0,0.0,0.0],"blending":null,"group_type":{"Delta":{"base_radius":255.0,"base_offset":60.0,"upper_arm_length":416.92325433,"lower_arm_length":808.0,"platform_offset":69.5,"platform_radius":76.0,"motor_angles":[0.0,120.0,240.0],"upper_arm_mass":3.09,"lower_arm_mass":0.815,"lower_plate_mass":0.828,"upper_arm_cm_radius":135.66,"upper_arm_cm_inertia":88819.45}},"world_limits_type":{"CylindricalZ":{"z_min":669.5,"z_max":826.0,"r_xy_max":400.0}}},{"axs_idx_vec":[0,1,2,3],"joint_pos_min_vec":[-45.0,-45.0,-45.0,-91.0],"joint_pos_max_vec":[90.0,90.0,90.0,91.0],"pos":[0.0,0.0,0.0,0.0,0.0,0.0],"blending":null,"group_type":{"Gantry":{}},"world_limits_type":null}],"cameras":[{"id":"Basler-23095347","exposure_time":100000.0,"pixel_size":3.45,"focal_length":3.5,"pos":[72.5,267.0,78.0,-0.026179938779914945,0.026179938779914945,3.141592653589793],"fixed_image_path":"demo_stand_test_img.png"}],"conveyors":[{"width":300.0,"length":1080.0,"cam_idx_vec":[0],"pos":[297.0,-510.0,820.0,0.0,0.0,1.5707963267948966],"descend_dist":50.0,"end_eff_delay":0.3}],"parts":[{"width":50.0,"length":80.0,"height":1.5,"mass":0.1,"inertia_zz":1.0,"label":"alphabetic","max_linear_error":15.0}]}'''))


######################################################################################################


def get_table_z_decend_accend(i):
    75.0 + i*0.13

    
init_network()
req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid


######################################################################################################
######################################## works up to here ############################################
######################################################################################################


# place all slaves in CSP mode
num_slaves = get_number_of_slaves()
for slv_idx in 0..num_slaves:
    set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP)

home_joint_pos = [0, 0, 0, 0]

labels = ["A", "D", "E", "E", "B"]
dist_bet_labels = 55.0
label_disp_bgn_pos  = [-200.0, -110.0, 750.0, FRAC_PI_2] # if the label rz pos is zero, the letters will be written oriented to be read along the x axis, but we want to write them along the y axis! so + 90 degrees!
conv_drop_off = [100.0, -300.0, 780.0, 0.0]
curr_label_disp_pos

SO2_BIT_OFF_DIGI_OUT_VAC_GEN = 18
SO3_BIT_OFF_DIGI_OUT_VAC_REL = 19

###############################################################

grp_idx = 0
cnv_idx = 0
prt_idx = 0
conv_axs_idx = 4

###############################################################
# group vel, acc, jrk, as % of max val
prcn = 5

# conveyor speed, 3x prcn is usually a ballanced robot/conveyor speed
cnv_spd = 15.0 # [mm/s]
###############################################################

group_servo_on(grp_idx)
axis_servo_on(conv_axs_idx)
time.sleep(1) # wait for servo on and brake release relays

cnv_mm_per_axis_rad = 60.0 # [mm/rad], this is a constant and it is basically the conveyor roller radius in mm
cnv_spd_rad_per_sec = cnv_spd/cnv_mm_per_axis_rad # [rad/s]

# start conveyor motion
axis_move_vel_def(conv_axs_idx, cnv_spd_rad_per_sec, prcn) # [rad/s] bec axis configured as revolute axis and not as a linear axis
#set_conv_spd(cnv_idx, cnv_spd) # [mm/s]

# start from home pos
group_move_pos_def(grp_idx, home_joint_pos, CoordType::Joint, prcn)
group_wait_motion_done(grp_idx)
time.sleep(1)

while 1:
    ############################################################################################################################
    ###############################################  Conveyor to table   #######################################################
    ############################################################################################################################
    for i in 0..labels.len():

        curr_label_disp_pos = label_disp_bgn_pos
        curr_label_disp_pos[1] += dist_bet_labels*i # increment y according to label index

        # pickup from conveyor
        #####################################################################################################################################
        if group_conv_intercept_def(grp_idx, cnv_idx, prt_idx, labels[i].to_owned(), curr_label_disp_pos[3], prcn): # this automatically rotates the end effector by half the amount the part needs to rotate by in the neg dir
            group_conv_descend_def(grp_idx, cnv_idx, prcn)

            group_wait_motion_done(grp_idx)
            coe_wr_u32(0, 0x60FE, 1, 1 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # bgn vaccume generation, SO2 pin 23+  pin 24-
            group_conv_track_def(grp_idx, cnv_idx, prcn)

            group_conv_ascend_def(grp_idx, cnv_idx, prcn)

            # dropoff onto table
            ####################################################################################################################################/

            # after a pickup or intercept conveyor move, the next move shall flip the sign of the rz value, to finish the placement, so the end effector doesn't need to rotate more than +/- 90 degrees
            end_angle = -get_group_bgn_pos(grp_idx, CoordType::World)[3]
            curr_label_disp_pos[3] = end_angle

            group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType::World, prcn)

            curr_label_disp_pos[2] += get_table_z_decend_accend(i) # z decend down
            group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType::World, prcn)

            group_wait_motion_done(grp_idx)
            coe_wr_u32(0, 0x60FE, 1, 0 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # end vaccume generation
            coe_wr_u32(0, 0x60FE, 1, 1 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # bgn vaccume release, SO3 pin 25+  pin 26-
            time.sleep(0.3)
            coe_wr_u32(0, 0x60FE, 1, 0 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # end vaccume release

            curr_label_disp_pos[2] -= get_table_z_decend_accend(i)
            group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType::World, prcn)
        else:
            print("conv intercept failed, label: {:} not found", labels[i])

    group_wait_motion_done(grp_idx)

    ############################################################################################################################
    ###############################################  Table to conveyor   #######################################################
    ############################################################################################################################
    for i in 0..labels.len():

        # pickup from table
        ############################################################################################################################
        curr_label_disp_pos = label_disp_bgn_pos
        curr_label_disp_pos[1] += dist_bet_labels*i # increment y according to label index
        group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType::World, prcn)

        curr_label_disp_pos[2] += get_table_z_decend_accend(i) # z decend down
        group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType::World, prcn)

        group_wait_motion_done(grp_idx)
        coe_wr_u32(0, 0x60FE, 1, 1 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # bgn vaccume generation, SO2 pin 23+  pin 24-
        time.sleep(0.3)

        curr_label_disp_pos[2] -= get_table_z_decend_accend(i)
        group_move_pos_def(grp_idx, curr_label_disp_pos, CoordType::World, prcn)

        # drop off onto conveyor
        #############################################################################################################################
        conv_drop_off[3] = rand::thread_rng().gen_range(-FRAC_PI_2..FRAC_PI_2) # use a random oreintation during drop of
        group_move_pos_def(grp_idx, conv_drop_off, CoordType::World, prcn)
        group_conv_descend_def(grp_idx, cnv_idx, prcn)

        group_wait_motion_done(grp_idx)
        coe_wr_u32(0, 0x60FE, 1, 0 << SO2_BIT_OFF_DIGI_OUT_VAC_GEN) # end vaccume generation
        coe_wr_u32(0, 0x60FE, 1, 1 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # bgn vaccume release, SO3 pin 25+  pin 26-
        group_conv_track_def(grp_idx, cnv_idx, prcn)
        coe_wr_u32(0, 0x60FE, 1, 0 << SO3_BIT_OFF_DIGI_OUT_VAC_REL) # end vaccume release

        group_conv_ascend_def(grp_idx, cnv_idx, prcn)
    
    # end at home pos
    group_move_pos_def(grp_idx, home_joint_pos, CoordType::Joint, prcn)
    group_wait_motion_done(grp_idx)
    time.sleep(1)
