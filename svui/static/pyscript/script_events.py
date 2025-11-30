from pyscript import document
from pyscript import when
from pyscript import window
from pyscript.ffi import create_proxy

# global flag to message the main script to stop
window.stop_flag = True
print("script_events.py loaded")

def disable_editor():
    """Disable the mpy-editor when script is running"""
    client_editor = document.querySelector('#arc-client-script') or document.querySelector('#client-script')
    if client_editor:
        client_editor.setAttribute('disabled', 'true')
        # Add visual indication that editor is disabled
        editor_div = document.querySelector('#arc-editor') or document.querySelector('#editor')
        if editor_div:
            editor_div.classList.add('editor-disabled')

def enable_editor():
    """Enable the mpy-editor when script is stopped"""
    client_editor = document.querySelector('#arc-client-script') or document.querySelector('#client-script')
    if client_editor:
        client_editor.removeAttribute('disabled')
        # Remove visual indication that editor is disabled
        editor_div = document.querySelector('#arc-editor') or document.querySelector('#editor')
        if editor_div:
            editor_div.classList.remove('editor-disabled')

# Listen for commands from parent window (for iframe mode)
def handle_parent_message(event):
    """Handle messages from parent window"""
    try:
        data = event.data
        
        # Access JsProxy properties using bracket notation or hasattr
        # In Micropython, event.data is a JsProxy, not a Python dict
        if not hasattr(data, 'type'):
            return
            
        msg_type = data.type if hasattr(data, 'type') else ''
        
        if msg_type == 'command':
            action = data.action if hasattr(data, 'action') else ''
            print(f"[Main] Received command from parent: {action}")
            
            if action == 'start':
                # Simulate start button click
                client_editor = document.querySelector('#arc-client-script') or document.querySelector('#client-script')
                if client_editor:
                    disable_editor()
                    window.stop_flag = False
                    
                    # Send message that script has started
                    window.parent.postMessage({
                        'type': 'pyscript-started',
                        'timestamp': window.Date.now(),
                        'source': 'parent-command'
                    }, '*')
                    
                    client_editor.process(client_editor.code, asRunButtonAction=True)
                    
            elif action == 'stop':
                # Simulate stop button click
                window.stop_flag = True
                enable_editor()
                
                # Send message that script has stopped
                window.parent.postMessage({
                    'type': 'pyscript-stopped',
                    'timestamp': window.Date.now(),
                    'source': 'parent-command'
                }, '*')
                
        elif msg_type == 'set-flag':
            flag_name = data.name if hasattr(data, 'name') else ''
            flag_value = data.value if hasattr(data, 'value') else None
            
            if flag_name == 'stop_flag' and flag_value is not None:
                print(f"[Main] Setting {flag_name} to {flag_value} from parent")
                window.stop_flag = bool(flag_value)
                
                # Broadcast status change
                window.parent.postMessage({
                    'type': 'pyscript-status',
                    'stop_flag': window.stop_flag,
                    'timestamp': window.Date.now()
                }, '*')
                
    except Exception as e:
        print(f"[Main] Error handling parent message: {e}")

# Register message listener
try:
    message_handler = create_proxy(handle_parent_message)
    window.addEventListener('message', message_handler)
    print("[Main] Message listener registered for parent commands")
except Exception as e:
    print(f"[Main] Error registering message listener: {e}")

@when("click", "#start_button")
def start_script(event):
    client_editor = document.querySelector('#arc-client-script') or document.querySelector('#client-script')
    # Disable the editor before starting the script
    disable_editor()
    # Then start the script
    window.stop_flag = False
    print("[Main] Start button clicked")
    
    # Send message that script has started
    try:
        window.postMessage({
            'type': 'pyscript-started',
            'timestamp': window.Date.now()
        }, '*')
    except Exception as e:
        print(f"[Main] Error sending start message: {e}")
    
    # Also send to parent if in iframe
    try:
        if hasattr(window, 'parent') and window.parent != window:
            window.parent.postMessage({
                'type': 'pyscript-started',
                'timestamp': window.Date.now(),
                'source': 'button-click'
            }, '*')
    except Exception as e:
        print(f"[Main] Error sending start message to parent: {e}")
    
    # Process the editor code
    # Note: The script should call signal_script_completion() when done
    if client_editor:
        client_editor.process(client_editor.code, asRunButtonAction=True)
    
@when("click", "#stop_button")
def stop_script(event):
    print("[Main] Stop button clicked")
    window.stop_flag = True
    
    # Send message that script has stopped
    try:
        window.postMessage({
            'type': 'pyscript-stopped',
            'timestamp': window.Date.now()
        }, '*')
    except Exception as e:
        print(f"[Main] Error sending stop message: {e}")
    
    # Re-enable the editor when stopping the script
    enable_editor()
    
    # Send message to parent window (if in iframe)
    try:
        if hasattr(window, 'parent') and window.parent != window:
            window.parent.postMessage({
                'type': 'pyscript-stopped',
                'timestamp': window.Date.now(),
                'source': 'button-click'
            }, '*')
    except Exception as e:
        print(f"[Main] Error sending stop message to parent: {e}")


