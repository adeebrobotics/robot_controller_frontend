from flask import Flask, request, jsonify
import os
import subprocess
import ctypes

app = Flask(__name__)

# Global variable to store the runtime process ID
runtime_pid = None

# Load the C shared library from the c_api directory
#lib_path = os.path.join(os.path.dirname(__file__), 'c_api', 'adeeb_api.dll')
#adeeb_lib = ctypes.CDLL(lib_path)

# Define argument types and return types for C functions
##adeeb_lib.init_network.restype = None
##adeeb_lib.get_number_of_slaves.restype = ctypes.c_uint64
#adeeb_lib.req_op.restype = None

# API to initialize the network
@app.route('/api/init_network', methods=['POST'])
def init_network():
    try:
        # Call the C API to initialize the network
        print ("init_network_") #print("todo implement me") #adeeb_lib.init_network()
        return jsonify({"status": "Network Initialized"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# API to get the number of slaves
@app.route('/api/get_number_of_slaves', methods=['GET'])
def get_number_of_slaves():
    try:
        # Call the C API to get the number of slaves
        num_slaves = 3 #adeeb_lib.get_number_of_slaves()
        return jsonify({"slaves": num_slaves})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# API to switch modes (PreOp and Op)
@app.route('/api/set_mode', methods=['POST'])
def set_mode():
    mode = request.json.get('mode')
    try:
        if mode == 'PreOp':
            print("todo implement me") #adeeb_lib.slave_req_preop(0)  # Example: Set first slave to PreOp
            return jsonify({"status": "Switched to PreOp mode"})
        elif mode == 'Op':
            print("todo implement me") #adeeb_lib.req_op()  # Switch all slaves to Op mode
            return jsonify({"status": "Switched to Op mode"})
        else:
            return jsonify({"error": "Invalid mode"}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500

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
    app.run(debug=True, port=5000)
