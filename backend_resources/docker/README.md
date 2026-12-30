# Docker Setup for ARC Controller

Two-stage Docker setup for fast rebuilds.

## Base Image (build once)

```bash
docker build -f Dockerfile.base -t arc_base:latest .
```

## Quick Run (uses existing svui build)

```bash
./run_docker.sh
```

## Ubuntu Desktop Launcher

On Ubuntu, install Docker Engine and make sure your user can run `docker` commands. Then install a desktop shortcut and application-menu entry:

```bash
chmod +x run_docker.sh
bash install-desktop-entry.sh
```

The shortcut opens a terminal, runs this folder's Docker workflow from the correct directory, and opens `http://127.0.0.1:55000` when the controller is ready. It uses `config_files/delta_config.yml` by default; pass a different config when launching `launch-desktop.sh` from a terminal.

If Docker reports permission denied, add your account to the `docker` group and sign out and back in:

```bash
sudo usermod -aG docker "$USER"
```

Membership in the `docker` group grants root-equivalent access to the machine. The launcher installs `svui/static/adeeb_robotics_logo.png` directly as the desktop icon; PNG needs no conversion.

## Common Options

```bash
./run_docker.sh --build-svui
./run_docker.sh --tag arc:dev
./run_docker.sh --arczip=controller.zip
./run_docker.sh --config config_files/scara_config.yml
./run_docker.sh --run-only --config=config_files/demo_stand_config.yml
```

## Command Reference

```bash
./run_docker.sh [OPTIONS]

Options:
  --build-svui        Build svui with pnpm release (default: skip)
  --run-only          Skip build/copy, only run existing container
  --config <path>     Controller config path relative to the release directory
  --arczip=<path>     Path to ARC controller zip file to extract
  -t, --tag <name>    Docker image tag (default: arc:latest)
  -h, --help          Show help message
```

## Selecting a configuration

The config path is passed to the container at runtime, so changing configs does not require rebuilding the image. Paths are relative to the controller release directory inside the image (`/tmp/soft/arc_backend/src/release/`).

```bash
./run_docker.sh --config config_files/delta_config.yml
./run_docker.sh --config=config_files/demo_stand_config.yml
./run_docker.sh --run-only --config config_files/scara_config.yml
```

If no config is supplied, `config_files/delta_config.yml` is used.

## Manual Build (if needed)

```bash
docker build -t arc:latest .
docker run --rm -i arc:latest config_files/demo_stand_config.yml
```

## Troubleshooting

### "arc_base:latest" not found

```bash
docker build -f Dockerfile.base -t arc_base:latest .
```

### SVUI build directory not found

```bash
./run_docker.sh --build-svui
```

### Manually enter docker

You need to first allow few validation tests by making following files visible:

```bash
# chmod +r /sys/class/dmi/id/product_serial
# chmod +r /sys/firmware/dmi/tables/smbios_entry_point
# chmod +r /sys/firmware/dmi/tables/DMI
```

```bash
docker run --rm -it --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id --cap-add=sys_nice --ulimit rtprio=99 --ulimit memlock=-1 --entrypoint /bin/bash arc
````
