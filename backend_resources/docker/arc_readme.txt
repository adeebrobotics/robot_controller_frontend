Thank you for testing out or Adeeb Robotics Controller software library.
To launch the library, run from the command prompt or terminal the following:

adeeb_robotics_controller <path_to_config_file>

The folder config_files contains example config files, you may use any of them,
for example:

adeeb_robotics_controller config_file/delta_config.yml

Now in a seperate command prompt or terminal, run the python motion script
as such: python3 <path_to_python_script>

The folder python_scripts contains example python test files, you may use
any of them except for arc.py, that is the helper script, for example:
python3 pack_expo_demo.py

Note that certain scripts are meant to run with certain configs, for example:

1. The pack_expo_demo.py and autorun.py scripts are meant to be run
with delta_config.yml and demo_stand_config.yml config files.

2. The serial_dh_example.py script is meant to be run with the 
kuka_7_axis_config.yml config file.

The config file is meant to define system settings, such as type of robot 
configured, and conveyor and container positions for pick and place.

The python script runs motion and io commands.

For more information on the config file and python scripts, please review
our "Motion Controller API" manual found on our downloads page:
https://www.adeebrobotics.com/downloads
