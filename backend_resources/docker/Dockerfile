# Docker container for the ARC backend server
# Author: Sachi
# Version: v0.1.0

# This should be used as a builder image. We can copy only the built files into the final image.

FROM ubuntu:latest

ARG ARAVIZ_VERSION=0.8.33
# Do we need a seperate user for stuff?
# RUN useradd -rm -d /home/arcuser -s /bin/bash -g root -u 1001 arcuser

# Add the controller code
RUN mkdir -p /tmp/soft
ADD ./aravis-${ARAVIZ_VERSION}.tar.xz /tmp/soft/

# Install dependencies
RUN apt-get update && apt-get install -y \
    llvm-dev \
    libclang-dev \
    clang \
    libopencv-dev \
    meson \
    dmidecode \
    vim

    
# Install dependencies for Araviz,
RUN apt install -y \
    libxml2-dev \
    libglib2.0-dev \
    cmake \
    libusb-1.0-0-dev \
    gobject-introspection \
    libgtk-3-dev \
    gtk-doc-tools \
    xsltproc \
    libgstreamer1.0-dev \
    libgstreamer-plugins-base1.0-dev \
    libgstreamer-plugins-good1.0-dev \
    libgirepository1.0-dev \
    gettext \
    pciutils

# Minimal Python setup: python3, pip, and required packages
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-requests \
  && rm -rf /var/lib/apt/lists/*

# Install Python packages used by the client utilities
# RUN python3 -m pip install --no-cache-dir requests

# TODO: as superuser, NOTE: fix this!
# RUN chown -R arcuser:users /home/arcuser/soft
# RUN chown -R arcuser:users /home/arcuser/arc_backend
WORKDIR /tmp/soft/aravis-${ARAVIZ_VERSION}
RUN meson setup build
RUN cd build && ninja -j4
RUN cd build && ninja install
RUN ldconfig

COPY ./arc_controller /tmp/soft/arc_backend
WORKDIR /tmp/soft/arc_backend/src/release/

EXPOSE 5000

# Simple runtime checks for executable and config, then run
RUN printf '%s\n' \
    '#!/usr/bin/env bash' \
    'set -euo pipefail' \
    'if [[ ! -x ./adeeb_robotics_controller ]]; then' \
    '  echo "Error: executable not found or not executable at $(pwd)/adeeb_robotics_controller" >&2' \
    '  exit 1' \
    'fi' \
    'if [[ ! -f config_files/delta_config.yml ]]; then' \
    '  echo "Error: config file not found at $(pwd)/config_files/delta_config.yml" >&2' \
    '  exit 1' \
    'fi' \
    'exec ./adeeb_robotics_controller config_files/delta_config.yml' \
    > /usr/local/bin/entrypoint.sh \
  && chmod +x /usr/local/bin/entrypoint.sh

CMD ["/usr/local/bin/entrypoint.sh"]
