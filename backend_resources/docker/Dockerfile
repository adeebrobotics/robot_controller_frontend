# Docker runtime image for the ARC backend server
# Author: Sachi
# Version: v0.1.0
#
# This uses the pre-built base image and only adds the ARC controller.
# Fast rebuilds for development iterations.

FROM arc_base:latest

COPY ./arc_controller /tmp/soft/arc_backend
WORKDIR /tmp/soft/arc_backend/src/release/

EXPOSE 55000

# Runtime checks for executable and selected config, then run
RUN printf '%s\n' \
    '#!/usr/bin/env bash' \
    'set -euo pipefail' \
    'CONFIG_FILE="${1:-config_files/delta_config.yml}"' \
    'if [[ "$#" -gt 1 ]]; then' \
    '  echo "Error: expected at most one config file argument" >&2' \
    '  exit 1' \
    'fi' \
    'if [[ ! -x ./adeeb_robotics_controller ]]; then' \
    '  echo "Error: executable not found or not executable at $(pwd)/adeeb_robotics_controller" >&2' \
    '  exit 1' \
    'fi' \
    'if [[ ! -f "$CONFIG_FILE" ]]; then' \
    '  echo "Error: config file not found at $(pwd)/$CONFIG_FILE" >&2' \
    '  exit 1' \
    'fi' \
    'exec ./adeeb_robotics_controller "$CONFIG_FILE"' \
    > /usr/local/bin/entrypoint.sh \
  && chmod +x /usr/local/bin/entrypoint.sh

ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["config_files/delta_config.yml"]


# docker run --rm -i --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id --cap-add=sys_nice --ulimit rtprio=99 --ulimit memlock=-1 arc
