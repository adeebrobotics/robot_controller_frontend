from pyscript import document
from pyscript import when
from pyscript import workers
from pyscript import window

# global flag to message the main script to stop
window.stop_flag = True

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

