from pyscript import fetch
from arc import *

# Remove direct imports of window and document
# from pyscript import window, document
# from pyscript import when, display

# Import js module for JavaScript interop
from js import console

# config = await get_config()
# set_config(config)

running = False
init_done = False

# Override the built-in print function to send messages to parent
import builtins
original_print = builtins.print

def custom_print(*args, **kwargs):
    # Convert all arguments to strings and join them
    output = " ".join(str(arg) for arg in args)
    output = "[PyScript] " + output
    # Log to console which is safe in worker context
    console.log(output)
    # Also call the original print for local display
    # original_print(*args, **kwargs)

# Replace the built-in print with our custom version
builtins.print = custom_print

print("init_dummy.py loaded, custom print set")

#TODO: remove/change this test
# @when("click", "#stop_button")
# def stop_script():
#     print("stop_script called...")
#     global running
#     running = False
