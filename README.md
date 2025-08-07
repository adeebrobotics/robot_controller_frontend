# Adeeb Robot Controller Frontend

A comprehensive robot control system for industrial Delta robots, featuring a modern web interface and cross-platform desktop application.

## 🤖 System Overview

**High-performance Delta robot controller** with real-time EtherCAT communication, 3D visualization, and integrated scripting environment.

- **Performance**: Up to 200 PPM, 0.05mm repeatability, 15kg payload
- **Interface**: Modern Svelte 5 web UI with 3D visualization
- **Desktop**: Cross-platform native app built with Tauri
- **Industrial**: Complete turn-key automation solution

## 📁 Repository Structure

- **[`svui/`](./svui/README.md)** - Main web UI application (Svelte 5 + Tauri desktop app)
- **[`backend_resources/`](./backend_resources/)** - Backend setup and testing resources
  - [`docker/`](./backend_resources/docker/README.md) - Docker containerization
  - [`dummy_server/`](./backend_resources/dummy_server/) - Rust mock server for development
- **[`docs/`](./docs/)** - Technical documentation and specifications
  - [`Typst Documentation/`](./docs/Typst%20Documentation/) - PDF manuals (robot specs, API docs)
  - [`3D_model_specs/`](./docs/3D_model_specs/) - Mechanical specifications

## 🚀 Quick Start

```bash
cd svui
pnpm install
pnpm dev  # Web UI at http://localhost:5173
```

For detailed setup instructions, see [`svui/README.md`](./svui/README.md).

## 📚 Documentation

- **[Web UI Documentation](./svui/README.md)** - Complete development guide
- **[Desktop App Setup](./svui/src-tauri/README.md)** - Tauri build instructions  
- **[Docker Deployment](./backend_resources/docker/README.md)** - Backend containerization
- **[API Documentation](./svui/docs/api/api_documentation.md)** - Complete API reference
- **[Technical Manuals](./docs/Typst%20Documentation/)** - Hardware specs and system docs

---

**Adeeb Robotics** - Industrial automation solutions with modern interfaces. 