# Docker folder for ARC Controller

This folder contains instructions needed for building a docker image to run a robot controller server.

## Setup

0. Pre-reqs:
    + docker,
    + arviz tarball,
    + arc_controller folder
1. New: Use the Bash helper script `arc_build_run.sh` to build and run.

### arc_build_run.sh (Bash only)

This script builds the Docker image and runs it with the required privileges.

Usage:

```bash
./arc_build_run.sh -l <label> [-x <app_executable.zip>]
```

Options:
- `-l <label>`: Required. Image tag suffix, e.g. `0.0.7` → `arc_0.0.7`.
- `-x <zip>`: Optional. Path to a ZIP that will be extracted into `arc_controller/src/release` before the build.

Requirements:
- Bash, Docker installed. `unzip` required if using `-x`.

Make executable and run:

```bash
chmod +x ./arc_build_run.sh
./arc_build_run.sh -l 0.0.7
# with a zipped app payload
./arc_build_run.sh -l 0.0.7 -x /path/to/app_executable.zip
```

Notes:
- This script must be run with Bash (e.g., `bash ./arc_build_run.sh ...`).
- The container runs with `--privileged` and `--network host` and mounts `/sys/class/dmi/id` for licensing.

---

### Manually placing the executable (no `-x`)

If you are not using the `-x` ZIP option, place the built app files manually so the Docker build can `COPY` them:

Expected layout inside this folder before building:

```
backend_resources/docker/
  arc_controller/
    src/
      release/
        adeeb_robotics_controller    # executable (must be executable)
        config/
          delta_config.yaml          # config file
        ...                          # any other required runtime assets
```

Create and populate the directory:

```bash
mkdir -p arc_controller/src/release
# Option A: unzip an archive you already have (manually)
unzip /path/to/app_executable.zip -d arc_controller/src/release
# Option B: copy your local build outputs
cp -r /path/to/local/build/* arc_controller/src/release/
# Ensure the binary is executable
chmod +x arc_controller/src/release/adeeb_robotics_controller
```

Then build/run (script or manual):

```bash
./arc_build_run.sh -l 0.0.7
# or
docker build -t arc_0.0.7 . 
docker run  -it --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id --cap-add=sys_nice --ulimit rtprio=99 --ulimit memlock=-1 arc_tag /bin/bash
```

The Docker image expects the working dir `/tmp/soft/arc_backend/src/release` to contain the executable and `config/delta_config.yaml` at runtime.

---

### Manual build/run (advanced)

```bash
docker build -t arc_tag .
docker run --rm -i --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id --cap-add=sys_nice --ulimit rtprio=99 --ulimit memlock=-1 arc_tag 
```

Inside the running container, the server is at `/tmp/soft/arc_backend/src/release`.
