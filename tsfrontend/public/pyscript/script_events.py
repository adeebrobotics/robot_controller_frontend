from pyscript import document
from pyscript import window, when, display

# global flag to message the main script to stop
window.stop_flag = False

@when("click", "#stop_button")
def stop_script():
    print("stop_script called...")
    window.stop_flag = True

@when("click", "#start_button")
def run_code(event):
    client_editor = document.querySelector('#client-script')
    print("run_code called...")

    client_editor.process(client_editor.code, asRunButtonAction = True)
