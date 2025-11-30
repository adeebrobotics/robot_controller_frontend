import json
import time
from math import pi
from pyscript import window
from SERVER import SERVER_URL

DEG_PER_RAD = 180/pi
init_done = False
server = SERVER_URL
session_id = None

# Ensure stop_flag is accessible
if not hasattr(window, 'stop_flag'):
    window.stop_flag = True

def check_running():
    """Check if the script should continue running"""
    try:
        return not window.stop_flag
    except Exception as e:
        print(f"[PyScript] Error while checking running state: {e}")
        return False

def custom_print(*args, **kwargs):
    """Custom print function that forwards output to JS/Svelte"""
    output = " ".join(str(arg) for arg in args)
    
    # Log to browser console
    try:
        window.console.log("[PyScript] " + output)
    except Exception as e:
        pass
    
    # Send to parent window using postMessage (for both iframe and no-iframe mode)
    try:
        window.postMessage({
            'type': 'pyscript-output',
            'content': output,
            'level': 'info',
            'timestamp': window.Date.now()
        }, '*')
    except Exception as e:
        pass
    
    # Also send to parent if in iframe
    try:
        if hasattr(window, 'parent') and window.parent != window:
            window.parent.postMessage({
                'type': 'pyscript-output',
                'content': output,
                'level': 'info',
                'timestamp': window.Date.now()
            }, '*')
    except Exception as e:
        pass
    
    # Also print to PyScript terminal (without prefix to avoid duplication)
    print(output)

# Expose Python status to JS
def get_python_status():
    """Return current Python status as a dictionary"""
    return {
        'stop_flag': window.stop_flag,
        'init_done': init_done,
        'session_id': session_id,
        'server': server,
        'timestamp': window.Date.now()
    }

def set_stop_flag(value):
    """Set the stop_flag from JS"""
    window.stop_flag = bool(value)
    
    # Broadcast status change
    try:
        window.postMessage({
            'type': 'pyscript-status',
            'stop_flag': window.stop_flag,
            'timestamp': window.Date.now()
        }, '*')
    except:
        pass
    
    return window.stop_flag

def signal_script_completion():
    """Signal that the script has completed execution.
    
    This should be called at the end of scripts to notify Svelte/JS
    that execution has finished. The editor state is managed separately.
    """
    try:
        # Set stop_flag to true to indicate script is done
        window.stop_flag = True
        
        # Send completion message
        window.postMessage({
            'type': 'pyscript-completed',
            'timestamp': window.Date.now(),
            'source': 'python-script'
        }, '*')
        
        # Also send to parent if in iframe
        if hasattr(window, 'parent') and window.parent != window:
            window.parent.postMessage({
                'type': 'pyscript-completed',
                'timestamp': window.Date.now(),
                'source': 'python-script'
            }, '*')
            
    except Exception as e:
        print(f"[init] Error signaling completion: {e}")

# Register functions to window for JS access
window.get_python_status = get_python_status
window.set_stop_flag = set_stop_flag
window.signal_script_completion = signal_script_completion

print("init.py loaded - Python status functions exposed to JS")
