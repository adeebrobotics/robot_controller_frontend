from flask import Flask, request, jsonify
import os
import subprocess

app = Flask(__name__)

# Global variable to store the runtime process ID
runtime_pid = None

# API to initialize the network
@app.route('/api/init_network', methods=['POST'])
def init_network():
    # Call the network initialization script
    # Replace with actual call to Adeeb Robotics Controller API
    return jsonify({"status": "Network Initialized"})

# API to switch modes
@app.route('/api/set_mode', methods=['POST'])
def set_mode():
    mode = request.json.get('mode')
    if mode == 'PreOp':
        # Handle PreOp mode
        pass
    elif mode == 'Op':
        # Handle Op mode
        pass
    return jsonify({"status": f"Switched to {mode} mode"})

# API to run the runtime script
@app.route('/api/run_runtime', methods=['POST'])
def run_runtime():
    global runtime_pid
    runtime_process = subprocess.Popen(['python', 'runtime.py'])
    runtime_pid = runtime_process.pid
    return jsonify({"status": "Runtime started", "pid": runtime_pid})

# API to kill the runtime process
@app.route('/api/kill_runtime', methods=['POST'])
def kill_runtime():
    global runtime_pid
    if runtime_pid:
        os.kill(runtime_pid, 9)
        runtime_pid = None
        return jsonify({"status": "Runtime process killed"})
    else:
        return jsonify({"error": "No process running"}), 400

if __name__ == '__main__':
    app.run(debug=True)

