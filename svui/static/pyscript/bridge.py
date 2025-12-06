"""
PyScript Bridge - Modern Communication Layer between PyScript and Svelte UI

This module:
- Exposes Python functions directly on window.pyscript
- Fires CustomEvents for asynchronous updates (Svelte reactivity)
- Manages editor state and execution lifecycle
- No postMessage, no iframe legacy code
"""

from pyscript import window, document
from pyscript.ffi import create_proxy

# ============================================================================
# Global State
# ============================================================================

_state = {
    'running': False,
    'stop_flag': True,
    'script_code': '',
    'has_script': False,
    'editor_element': None
}

# Store proxy references to prevent garbage collection
_proxies = []

# ============================================================================
# Event Helpers
# ============================================================================

def _fire_event(event_name: str, detail=None):
    """
    Fire a CustomEvent that JavaScript/Svelte can listen to
    
    Args:
        event_name: Event name (e.g., 'pyscript:started')
        detail: Event detail data (will be available as event.detail)
    """
    try:
        event_options = {
            'bubbles': True,
            'cancelable': False
        }
        if detail is not None:
            event_options['detail'] = detail
            
        event = window.CustomEvent.new(event_name, event_options)
        window.dispatchEvent(event)
    except Exception as e:
        print(f"[Bridge] Error firing event {event_name}: {e}")

def _log_output(content: str, level: str = 'info'):
    """
    Log output and fire output event
    
    Args:
        content: The output content
        level: Log level ('info', 'error', 'warning', 'debug')
    """
    # Print to console
    print(f"[PyScript] {content}")
    
    # Fire event for UI
    _fire_event('pyscript:output', {
        'content': content,
        'level': level,
        'timestamp': window.Date.now()
    })

# ============================================================================
# Editor Management
# ============================================================================

def _get_editor():
    """Get the PyScript editor element"""
    if _state['editor_element'] is None:
        _state['editor_element'] = (
            document.querySelector('#arc-client-script') or
            document.querySelector('#client-script')
        )
    return _state['editor_element']

def _disable_editor():
    """Disable the editor during script execution"""
    editor = _get_editor()
    if editor:
        editor.setAttribute('disabled', 'true')
        
        # Add visual indication
        editor_div = (
            document.querySelector('#arc-editor') or
            document.querySelector('#editor')
        )
        if editor_div:
            editor_div.classList.add('editor-disabled')

def _enable_editor():
    """Enable the editor after script execution"""
    editor = _get_editor()
    if editor:
        editor.removeAttribute('disabled')
        
        # Remove visual indication
        editor_div = (
            document.querySelector('#arc-editor') or
            document.querySelector('#editor')
        )
        if editor_div:
            editor_div.classList.remove('editor-disabled')

# ============================================================================
# Public API Functions (Exposed on window.pyscript)
# ============================================================================

def start():
    """
    Start script execution
    
    Returns:
        bool: True if started successfully, False otherwise
    """
    try:
        editor = _get_editor()
        if not editor:
            _log_output('Editor not found', 'error')
            return False
        
        # Update state
        _state['running'] = True
        _state['stop_flag'] = False
        
        # Disable editor
        _disable_editor()
        
        # Fire started event
        _fire_event('pyscript:started', {
            'timestamp': window.Date.now(),
            'source': 'api-call'
        })
        
        _log_output('Script execution started')
        
        # Execute the script
        editor.process(editor.code, asRunButtonAction=True)
        
        return True
        
    except Exception as e:
        error_msg = str(e)
        _log_output(f'Error starting script: {error_msg}', 'error')
        _fire_event('pyscript:error', {
            'error': error_msg,
            'timestamp': window.Date.now()
        })
        return False

def stop():
    """
    Stop script execution
    
    Returns:
        bool: True if stopped successfully, False otherwise
    """
    try:
        # Update state
        _state['running'] = False
        _state['stop_flag'] = True
        
        # Enable editor
        _enable_editor()
        
        # Fire stopped event
        _fire_event('pyscript:stopped', {
            'timestamp': window.Date.now(),
            'source': 'api-call'
        })
        
        _log_output('Script execution stopped')
        
        return True
        
    except Exception as e:
        error_msg = str(e)
        _log_output(f'Error stopping script: {error_msg}', 'error')
        _fire_event('pyscript:error', {
            'error': error_msg,
            'timestamp': window.Date.now()
        })
        return False

def reset():
    """Reset PyScript state to initial values"""
    try:
        # Stop if running
        if _state['running']:
            stop()
        
        # Reset state
        _state['running'] = False
        _state['stop_flag'] = True
        _state['script_code'] = ''
        _state['has_script'] = False
        
        # Enable editor
        _enable_editor()
        
        _log_output('PyScript state reset')
        
    except Exception as e:
        error_msg = str(e)
        _log_output(f'Error resetting: {error_msg}', 'error')

def get_status():
    """
    Get current PyScript status
    
    Returns:
        dict: Status object with isRunning, stopFlag, hasScript, timestamp
    """
    editor = _get_editor()
    has_script = False
    
    if editor and hasattr(editor, 'code'):
        has_script = bool(editor.code and editor.code.strip())
    
    return {
        'isRunning': _state['running'],
        'stopFlag': _state['stop_flag'],
        'hasScript': has_script,
        'timestamp': window.Date.now()
    }

def is_running():
    """
    Check if script is currently running
    
    Returns:
        bool: True if running, False otherwise
    """
    return _state['running']

def set_script(code: str):
    """
    Set the script code
    
    Args:
        code: Python code to set
    """
    try:
        _state['script_code'] = code
        _state['has_script'] = bool(code and code.strip())
        
        editor = _get_editor()
        if editor and hasattr(editor, 'code'):
            editor.code = code
            
    except Exception as e:
        _log_output(f'Error setting script: {e}', 'error')

def get_script():
    """
    Get the current script code
    
    Returns:
        str: Current script code
    """
    try:
        editor = _get_editor()
        if editor and hasattr(editor, 'code'):
            return editor.code
        return _state['script_code']
    except Exception as e:
        _log_output(f'Error getting script: {e}', 'error')
        return ''

# ============================================================================
# Event Handlers
# ============================================================================

def _handle_script_completion():
    """Handle script completion (called from user scripts)"""
    try:
        _state['running'] = False
        _state['stop_flag'] = True
        
        _enable_editor()
        
        _fire_event('pyscript:completed', {
            'timestamp': window.Date.now()
        })
        
        _log_output('Script execution completed')
        
    except Exception as e:
        _log_output(f'Error handling completion: {e}', 'error')

# ============================================================================
# Initialization
# ============================================================================

def _initialize():
    """Initialize the PyScript bridge"""
    try:
        # Create proxied functions (required for MicroPython FFI)
        start_proxy = create_proxy(start)
        stop_proxy = create_proxy(stop)
        reset_proxy = create_proxy(reset)
        get_status_proxy = create_proxy(get_status)
        is_running_proxy = create_proxy(is_running)
        set_script_proxy = create_proxy(set_script)
        get_script_proxy = create_proxy(get_script)
        completion_proxy = create_proxy(_handle_script_completion)
        
        # Store proxies to prevent garbage collection
        _proxies.extend([
            start_proxy, stop_proxy, reset_proxy,
            get_status_proxy, is_running_proxy,
            set_script_proxy, get_script_proxy,
            completion_proxy
        ])
        
        # Create the API object with proxied functions
        api = {
            'start': start_proxy,
            'stop': stop_proxy,
            'reset': reset_proxy,
            'getStatus': get_status_proxy,
            'isRunning': is_running_proxy,
            'setScript': set_script_proxy,
            'getScript': get_script_proxy,
        }
        
        # Expose on window
        window.pyscript = api
        
        # Also expose signal_script_completion for backward compatibility
        window.signal_script_completion = completion_proxy
        
        # Fire ready event
        _fire_event('pyscript:ready')
        
        print('[Bridge] PyScript bridge initialized successfully')
        print('[Bridge] API available at window.pyscript')
        
    except Exception as e:
        print(f'[Bridge] Error during initialization: {e}')

# Run initialization
_initialize()
