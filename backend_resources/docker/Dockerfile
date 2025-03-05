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

# TODO: as superuser, NOTE: fix this!
# RUN chown -R arcuser:users /home/arcuser/soft
# RUN chown -R arcuser:users /home/arcuser/arc_backend
WORKDIR /tmp/soft/aravis-${ARAVIZ_VERSION}
RUN meson setup build
RUN cd build && ninja -j4
RUN cd build && ninja install
RUN ldconfig

COPY ./arc_controller /tmp/soft/arc_backend
WORKDIR /tmp/soft/arc_backend/robot_controller/src/release/

EXPOSE 5000
# CMD ["bin/adeeb_robotics_controller", "eth0"]
