    from pyscript import fetch
    from arc import *

    # config = await get_config()
    # set_config(config)

    await init_network()
    # req_op, init_axes not implemented in server
    # await req_op()       # request op before initializing axes, because as soon as axes are marked initialized, the forward kinematics will run on them
    # await init_axes()    # and we don't want the forward kinematics to run on wrong axes values, because it may give false forward kinematics failed errors by the time axes values are valid

    CIA402_MODE_OF_OP_CSP = 8

    # place all slaves in CSP mode
    num_slaves = await get_number_of_slaves()
    for slv_idx in range(num_slaves):
        await set_cia402_op_mode(slv_idx, CIA402_MODE_OF_OP_CSP)

    running = False

    def stop_script():
        running = False
