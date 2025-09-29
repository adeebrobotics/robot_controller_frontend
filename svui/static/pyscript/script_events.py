from pyscript import document
from pyscript import when
from pyscript import window

# global flag to message the main script to stop
window.stop_flag = True

def disable_editor():
    """Disable the mpy-editor when script is running"""
    client_editor = document.querySelector('#client-script')
    if client_editor:
        client_editor.setAttribute('disabled', 'true')
        # Add visual indication that editor is disabled
        editor_div = document.querySelector('#editor')
        if editor_div:
            editor_div.classList.add('editor-disabled')

def enable_editor():
    """Enable the mpy-editor when script is stopped"""
    client_editor = document.querySelector('#client-script')
    if client_editor:
        client_editor.removeAttribute('disabled')
        # Remove visual indication that editor is disabled
        editor_div = document.querySelector('#editor')
        if editor_div:
            editor_div.classList.remove('editor-disabled')

@when("click", "#start_button")
def start_script(event):
    client_editor = document.querySelector('#client-script')
    # Disable the editor before starting the script
    disable_editor()
    # Then start the script
    window.stop_flag = False
    print("[Main] Start button clicked")
    client_editor.process(client_editor.code, asRunButtonAction=True)
    
@when("click", "#stop_button")
def stop_script(event):
    print("[Main] Stop button clicked")
    window.stop_flag = True
    # Re-enable the editor when stopping the script
    enable_editor()
    window.postMessage("stop_flag", "*")


