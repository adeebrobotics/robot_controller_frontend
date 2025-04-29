from pyscript import document
from pyscript import when
from pyscript import workers
from pyscript import window

# global flag to message the main script to stop
window.stop_flag = True

# Override the built-in print function to send messages to parent
import builtins
original_print = builtins.print

def custom_print(*args, **kwargs):
    # Convert all arguments to strings and join them
    output = " ".join(str(arg) for arg in args)
    
    # Send to parent window
    window.parent.postMessage({
        'type': 'pyscript-output',
        'content': output + '\n'  # Add newline for each print
    }, '*')
    
    # Also call the original print for local display
    original_print(*args, **kwargs)

# Replace the built-in print with our custom version
builtins.print = custom_print


@when("click", "#start_button")
def start_script(event):
    client_editor = document.querySelector('#client-script')
    # Then start the script
    window.stop_flag = False
    print("[Main] Start button clicked")
    client_editor.process(client_editor.code, asRunButtonAction=True)
    
@when("click", "#stop_button")
def stop_script(event):
    print("[Main] Stop button clicked")
    window.stop_flag = True
    window.postMessage("stop_flag", "*")


