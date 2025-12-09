"""
PyScript Initialization Module
Provides utility functions and global state for PyScript execution
Worker thread - accesses shared Python state from bridge.py
"""

from math import pi
from SERVER import SERVER_URL

# Import shared state from bridge (main thread)
# NOTE: This works because Python modules share state in PyScript
try:
    from bridge import _state as bridge_state
except ImportError:
    # Fallback if bridge not loaded yet
    bridge_state = None
    print("[init] Warning: Could not import bridge state")

# ============================================================================
# Constants
# ============================================================================

DEG_PER_RAD = 180/pi

# ============================================================================
# Global State
# ============================================================================

init_done = False
server = SERVER_URL
session_id = None

# ============================================================================
# Utility Functions
# ============================================================================

def check_running():
    """
    Check if the script should continue running
    Accesses shared Python state from bridge.py (main thread)
    
    Returns:
        bool: True if script should continue, False if should stop
    """
    try:
        if bridge_state is not None:
            return not bridge_state['stop_flag']
        else:
            # Fallback: assume should stop if bridge not loaded
            print("[init] Warning: bridge_state not available in check_running()")
            return False
    except Exception as e:
        print(f"[init] Error checking running state: {e}")
        return False

def get_python_status():
    """
    Get current Python runtime status
    
    Returns:
        dict: Status object with init_done, session_id, server info
    """
    stop_flag = True
    if bridge_state is not None:
        stop_flag = bridge_state.get('stop_flag', True)
    
    return {
        'stop_flag': stop_flag,
        'init_done': init_done,
        'session_id': session_id,
        'server': server,
    }

# ============================================================================
# Expose Utilities to JavaScript
# ============================================================================

# Expose status function for debugging/monitoring
# window.get_python_status = get_python_status

print("[init] init.py loaded - Python environment initialized")
print(f"[init] Server URL: {server}")
print(f"[init] DEG_PER_RAD: {DEG_PER_RAD}")
