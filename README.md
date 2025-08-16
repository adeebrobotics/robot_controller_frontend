# Adeeb Robot Controller Frontend

Robot control system with modern web interface and cross-platform desktop application. Supports multiple robot types with extensible architecture.

## System Overview

General-purpose robot controller with real-time control, 3D visualization, and integrated scripting environment.

**Key Features:**
- Open ecosystem compatible with standard commercial hardware
- Modern API with intuitive defaults
- Extensible robot model architecture (Delta, SCARA, Cartesian, etc.)
- S-curve interpolation with torque modeling
- 6-DOF camera warping for vision applications
- Up to 4X faster refresh rates
- Cross-platform support (Windows, macOS, Linux)

**Example Robot Specifications (ARC1000 Delta):**
- Up to 200 PPM pick rate
- 0.05mm repeatability
- 15kg payload capacity
- 1000mm diameter workspace

## Repository Structure

- **[`svui/`](./svui/README.md)** - Web UI application (Svelte 5 + Tauri desktop app)
- **[`backend_resources/`](./backend_resources/)** - Backend setup and testing resources
  - [`docker/`](./backend_resources/docker/README.md) - Docker containerization
    - [`setup_docker_opensuse.md`](./backend_resources/docker/setup_docker_opensuse.md) - Real-time setup for openSUSE
  - [`dummy_server/`](./backend_resources/dummy_server/) - Rust mock server for development
- **[`docs/`](./docs/)** - Technical documentation and specifications
  - [`Typst Documentation/`](./docs/Typst%20Documentation/) - PDF manuals (robot specs, API docs)
  - [`3D_model_specs/`](./docs/3D_model_specs/) - Mechanical specifications

## Quick Start

```bash
cd svui
pnpm install
pnpm dev  # Web UI at http://localhost:5173
```

For detailed setup instructions, see [`svui/README.md`](./svui/README.md).

## Documentation

- **[Web UI Documentation](./svui/README.md)** - Complete development guide
- **[Desktop App Setup](./svui/src-tauri/README.md)** - Tauri build instructions  
- **[Docker Deployment](./backend_resources/docker/README.md)** - Backend containerization
  - **System Requirements**: Docker container needs access to machine serial info (`/sys/class/dmi/id`) for licensing and real-time CPU scheduling capabilities
  - **[OpenSUSE Real-time Setup](./backend_resources/docker/setup_docker_opensuse.md)** - Configure real-time thread access on openSUSE systems
- **[API Documentation](./svui/docs/api/api_documentation.md)** - Complete API reference
- **[Technical Manuals](./docs/Typst%20Documentation/)** - Hardware specs and system documentation

## Solutions Available

- **Turn-Key Pick & Place** - Complete automation solution
- **Robot Hardware** - Various robot types with open ecosystem compatibility  
- **Adeeb Robotics Controller** - Motion controller for robots and general automation

---

[Adeeb Robotics](https://www.adeebrobotics.com/) - Open ecosystem industrial automation 