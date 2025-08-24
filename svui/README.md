# Robot Controller UI (svui)

A modern web-based interface for controlling and monitoring Adeeb robotic systems, built with Svelte 5 and packaged as a cross-platform desktop application using Tauri.

## Overview

The Robot Controller UI provides a comprehensive interface for:
- **Real-time robot control** via jog panels and scripting
- **3D visualization** of robot movements and workspace
- **Configuration management** for robot parameters and settings  
- **Live monitoring** of robot status, positions, and alarms
- **Script execution** with integrated Python/MicroPython environment
- **Simulation mode** for development and testing without hardware

## Features

### Core Functionality

- 🎮 **Jog Panel**: Direct manual control of robot axes with customizable step sizes
- 🏗️ **3D Visualization**: Real-time robot model display with Three.js rendering
- ⚙️ **Configuration Manager**: GUI-based setup for axes, groups, cameras, and conveyors
- 📜 **Script Editor**: Integrated Python scripting environment with PyScript/MicroPython
- 📊 **Real-time Monitoring**: Live data streams for position, status, and system health
- 🖥️ **Console Logging**: Real-time debug output and system messages
- 🔗 **Dual Mode Operation**: Switch between simulation and live robot connection

### User Interface

- **Responsive Layout**: Resizable panels with collapsible sidebar navigation
- **Modern Design**: TailwindCSS-based UI with shadcn/ui components
- **Dark/Light Themes**: Automatic theme detection and manual override
- **Cross-Platform**: Native desktop app for Windows, macOS, and Linux

## Architecture

### Technology Stack

#### Frontend Framework
- **Svelte 5** with runes for reactive state management
- **SvelteKit** for application structure and routing
- **TypeScript** for type safety and developer experience

#### UI Framework  
- **TailwindCSS 4** for styling and layout
- **shadcn/ui** component library (Svelte port)
- **Lucide Svelte** for icons
- **bits-ui** for accessible components

#### 3D Graphics & Visualization
- **Three.js** for 3D robot model rendering
- **Custom painters** for axis visualization and workspace display

#### Desktop Application
- **Tauri** (Rust + WebView) for native desktop packaging
- **Cross-platform** builds for Windows, macOS, Linux

#### Scripting Environment
- **PyScript** for browser-based Python execution  
- **MicroPython WASM** for embedded scripting capabilities

### Application Structure

```
src/
├── lib/
│   ├── components/
│   │   ├── panels/           # Main UI panels
│   │   │   ├── jog/         # Robot control interface
│   │   │   ├── viz3d/       # 3D visualization
│   │   │   ├── settings/    # Configuration management
│   │   │   ├── scripting/   # Script editor
│   │   │   └── console/     # Debug output
│   │   └── ui/              # Reusable UI components
│   ├── stores/              # Svelte 5 state management
│   │   ├── controller/      # Robot configuration
│   │   ├── system/          # App state & connection
│   │   └── roboViz/         # 3D visualization state
│   ├── services/            # Business logic & API calls
│   ├── api/                 # HTTP client & API endpoints
│   ├── painters/            # 3D rendering utilities
│   └── types/               # TypeScript definitions
└── routes/                  # SvelteKit pages
```

### State Management

The application uses **Svelte 5 runes** (`$state`, `$derived`, `$effect`) for reactive state management:

- **System Store**: Connection status, simulation mode, environment info
- **Controller Store**: Robot configuration, axes, groups, and settings  
- **RoboViz Store**: 3D model state, positions, and visualization data
- **Console Store**: Log messages and debug output

### Communication Architecture

```
UI Components → Stores → Services → API Layer → Robot Controller Backend
                                      ↓
                              HTTP/WebSocket (127.0.0.1:5000)
```

## Development

### Prerequisites

#### Required Tools
- **Node.js** (v18 or higher)
- **pnpm** (package manager)
- **Rust** (for Tauri builds)

#### Platform Dependencies

##### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install libwebkit2gtk-4.0-dev build-essential curl wget file \
  libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
```

##### macOS  
```bash
xcode-select --install
```

##### Windows
- Install Microsoft Visual Studio Build Tools
- WebView2 runtime (usually pre-installed on Windows 11)

### Installation

1. Install node application
```bash
# Clone repository and navigate to UI directory
cd robot_controller_frontend/svui

# Install dependencies
pnpm install
```

2. Install pyscript dependencies according to the [pyscript documentation](static/pyscript/README.pyscript.md)

3. Copy the Robot Model 3D assets to the static directory
```bash
cp -R models/glb_files/ARC1000 src/lib/assets/glb_files/
```

### Development Workflow

#### Web Development (Recommended)
```bash
# Start development server with hot reload
pnpm dev

# View at http://127.0.0.1:5173
```

#### Desktop Development
```bash
# Start Tauri development mode
pnpm tauri dev
```

#### Code Quality
```bash
# Type checking
pnpm check

# Type checking with watch mode  
pnpm check:watch

# Svelte compilation check
pnpm prepare
```

### Building

#### Web Build
```bash
# Production web build
pnpm build

# Preview production build
pnpm preview
```

#### Desktop Build
```bash
# Build desktop application
pnpm tauri build

# Release build with optimizations
pnpm build:release
pnpm tauri build
```

#### Build Outputs
- **Web**: `build/` directory
- **Desktop**: `src-tauri/target/release/`
  - Linux: `app` executable
  - macOS: `bundle/macos/Adeeb Robot Controller.app`
  - Windows: `app.exe`

### Environment Modes

The application supports three environment modes:

- **Development** (`pnpm dev`): Full debugging, hot reload, development tools
- **Production** (`pnpm build`): Optimized build with source maps
- **Release** (`pnpm build:release`): Maximum optimization, no debug info

Environment information is displayed in the status bar during development.

## Configuration

### Default Settings

- **Server Address**: `127.0.0.1:5000`
- **Default Robot Model**: ARC1000 (Delta robot)
- **Simulation Mode**: Enabled by default for development

### Runtime Configuration

Settings can be modified through the UI Settings panel:
- Server connection parameters
- Robot configuration (axes, groups, limits)
- Camera and conveyor settings
- Simulation/live mode toggle

## Contributing

Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines, coding standards, and contribution workflow.

## Project Structure

This UI is part of a larger robot controller system:
- **Backend API**: Robot control server (Python/FastAPI)
- **Frontend UI**: This Svelte application  
- **Embedded**: Robot firmware and low-level control

## License

[License information to be added]
