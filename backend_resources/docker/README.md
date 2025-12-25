# Docker Setup for ARC Controller

Simple Docker setup for running the robot controller server.

## Quick Start

Run the helper script:

```bash
./run_docker.sh
```

This will build the svelte frontend on the `svui` directory and place it in the correct directory before building and running the Docker container.

If you want to skip building the frontend, you can run:

```bash
./run_docker.sh --docker-only
```


## Manual Setup (Optional)

If needed, you can manually place files in `arc_controller/src/release/` before running the script:

```bash
mkdir -p arc_controller/src/release
cp -r /path/to/build/* arc_controller/src/release/
chmod +x arc_controller/src/release/adeeb_robotics_controller
```
