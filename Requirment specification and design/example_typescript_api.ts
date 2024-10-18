enum CoordType {
  World = 1,
  Joint,
}


function group_move_pos_dev(grp_idx: number, end_pos: Array<number>, coord_type: CoordType) {
    // route calls to backend server here
    console.log("group_move_pos_dev() just called")
}

////////////////////////////////////////////////////////////////
// code above is provided as a typescript library for the user to import

group_move_pos_dev(0, [10.0, 20.0, 800.0], CoordType.World)