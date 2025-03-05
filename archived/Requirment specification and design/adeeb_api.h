#include <stdint.h>

//////////////////////////////////////////////////////////////////////////
// ethercat network initialization
//////////////////////////////////////////////////////////////////////////
void init_network(); // scans for slaves, and places them all in init then preop ecat state automatically

uint64_t get_number_of_slaves();

uint32_t get_vendor_id   (uint64_t slv_idx);
uint32_t get_product_code(uint64_t slv_idx);
uint32_t get_revision_no (uint64_t slv_idx);

void slave_req_init (uint64_t slv_idx);
void slave_req_preop(uint64_t slv_idx);
void req_op(); // this is for all slaves


//////////////////////////////////////////////////////////////////////////
// object dictionary get info, to generate object table
//////////////////////////////////////////////////////////////////////////
// object type string, ignore all other types for now
// "USINT": uint8_t,  "UINT": uint16_t,  "UDINT": uint32_t
//  "SINT":  int8_t,   "INT":  int16_t,   "DINT":  int32_t

// object access string
// "ro": read only,   "rw": read/write
uint64_t get_dict_number_of_objects(uint64_t slv_idx);
uint32_t get_dict_object_index     (uint64_t obj_idx); // obj_idx here is different from object index, obj_idx is the index in the dictionary list
char*    get_dict_object_name      (uint64_t obj_idx);
char*    get_dict_object_type      (uint64_t obj_idx);
char*    get_dict_object_access    (uint64_t obj_idx);


//////////////////////////////////////////////////////////////////////////
// object dictionary read/write api's
//////////////////////////////////////////////////////////////////////////
uint8_t  coe_rd_u8 (uint64_t slv_idx, uint16_t index, uint8_t sub_index);
uint16_t coe_rd_u16(uint64_t slv_idx, uint16_t index, uint8_t sub_index);
uint32_t coe_rd_u32(uint64_t slv_idx, uint16_t index, uint8_t sub_index);

void     coe_wr_u8 (uint64_t slv_idx, uint16_t index, uint8_t sub_index, uint8_t  val);
void     coe_wr_u16(uint64_t slv_idx, uint16_t index, uint8_t sub_index, uint16_t val);
void     coe_wr_u32(uint64_t slv_idx, uint16_t index, uint8_t sub_index, uint32_t val);


//////////////////////////////////////////////////////////////////////////
// motion
//////////////////////////////////////////////////////////////////////////
// spd 1-100, 1: slowest, 100: fastest
// wait_motion_done: blocks until all pending motion on axis is completed, you probably need a messaging/notification system for this

// axis commands
bool axis_enable (uint64_t axs_idx);
bool axis_disable(uint64_t axs_idx);
bool axis_move   (uint64_t axs_idx, double pos, uint8_t spd);
void axis_wait_motion_done(uint64_t axs_idx);

// group commands
bool group_enable    (uint64_t grp_idx);
bool group_disable   (uint64_t grp_idx);
bool group_move_joint(uint64_t grp_idx, double* pos, uint8_t spd);
bool group_move_world(uint64_t grp_idx, double* pos, uint8_t spd);
void group_wait_motion_done(uint64_t grp_idx);

//////////////////////////////////////////////////////////////////////////
// config
//////////////////////////////////////////////////////////////////////////
// for get api's, -1 returned means failure, for set api's false returned means failure

void append_axis();
void append_delta_group();

double get_delta_upper_arm_length(uint64_t grp_idx);
bool   set_delta_upper_arm_length(uint64_t grp_idx, double upper_arm_length);

double get_delta_lower_arm_length(uint64_t grp_idx);
bool   set_delta_lower_arm_length(uint64_t grp_idx, double upper_arm_length);

