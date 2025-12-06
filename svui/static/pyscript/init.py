"""
PyScript Initialization Module
Provides utility functions and global state for PyScript execution
"""

from math import pi
from pyscript import window
from SERVER import SERVER_URL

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
    
    Returns:
        bool: True if script should continue, False if should stop
    """
    try:
        return not window.stop_flag
    except Exception as e:
        print(f"[init] Error checking running state: {e}")
        return False

def get_python_status():
    """
    Get current Python runtime status
    
    Returns:
        dict: Status object with init_done, session_id, server info
    """
    return {
        'stop_flag': window.stop_flag if hasattr(window, 'stop_flag') else True,
        'init_done': init_done,
        'session_id': session_id,
        'server': server,
        'timestamp': window.Date.now()
    }

# ============================================================================
# Expose Utilities to JavaScript
# ============================================================================

# Expose status function for debugging/monitoring
window.get_python_status = get_python_status

print("[init] init.py loaded - Python environment initialized")
print(f"[init] Server URL: {server}")
print(f"[init] DEG_PER_RAD: {DEG_PER_RAD}")
