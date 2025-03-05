# Docker folder for ARC Controller

This folder contains instructions needed for building a docker image to run a robot controller server.

## Setup

0. Pre-reqs:
    + docker,
    + arviz tarball,
    + arc_controller folder
1. Run `docker build -t arc_tag .`
2. To start a container, 
    --`docker run -i -t --privileged -v /sys/class/dmi/id:/sys/class/dmi/id arcdocker /bin/bash`
    `docker run -i -t --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id arcdocker /bin/bash`

    We need the privileged mode with access to the serial number for the licence to work.
3. Run the server:
    Change to the folder `/tmp/soft/arc_backend/robot_controller/src/release`
    `# ./bin/adeeb_robotics_controller eth0`
