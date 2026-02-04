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

# Simple runtime checks for executable and config, then run
ARG CFG_FILE=config_files/delta_config.yml
RUN printf '%s\n' \
    '#!/usr/bin/env bash' \
    'set -euo pipefail' \
    'if [[ ! -x ./adeeb_robotics_controller ]]; then' \
    '  echo "Error: executable not found or not executable at $(pwd)/adeeb_robotics_controller" >&2' \
    '  exit 1' \
    'fi' \
    "if [[ ! -f ${CFG_FILE} ]]; then" \
    "  echo \"Error: config file not found at \$(pwd)/${CFG_FILE}\" >&2" \
    '  exit 1' \
    'fi' \
    "exec ./adeeb_robotics_controller ${CFG_FILE}" \
    > /usr/local/bin/entrypoint.sh \
  && chmod +x /usr/local/bin/entrypoint.sh

CMD ["/usr/local/bin/entrypoint.sh"]
