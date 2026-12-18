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
                              HTTP/WebSocket (127.0.0.1:55000)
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
cp -R models/glb_files/Adeeb-D1000Z src/lib/assets/glb_files/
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

The build process involves several steps to prepare assets and create both web and desktop applications.

#### Prerequisites for Building

Before building, ensure you have:
1. **Dependencies installed**: `pnpm install`
2. **Assets copied**: PyScript, MicroPython, and 3D models
3. **Rust toolchain**: For Tauri desktop builds

#### Asset Preparation

The application requires several external assets that must be copied before building:

```bash
# Copy all required assets (PyScript, MicroPython, 3D models)
pnpm run build:assets

# Or copy assets individually:
pnpm run copy:pyscript      # Copy PyScript runtime
pnpm run copy:micropython   # Copy MicroPython WASM
```

**Asset Details:**
- **PyScript**: Browser-based Python runtime from `@pyscript/core`
- **MicroPython**: WASM-based Python interpreter from `@micropython/micropython-webassembly-pyscript`
- **3D Models**: Robot GLB files (should be in `src/lib/assets/glb_files/Adeeb-D1000Z/`)

#### Web Build

```bash
# Development build
pnpm build

# Production build with optimizations
pnpm build:release

# Preview production build locally
pnpm preview
```

#### Desktop Build (Tauri)

```bash
# Development desktop build
pnpm tauri:dev

# Production desktop build
pnpm tauri:build

# Platform-specific builds
pnpm tauri:build:linux     # Linux x86_64
pnpm tauri:build:windows   # Windows x86_64
pnpm tauri:build:macos     # macOS x86_64
```

#### Complete Build Process

For a full production build including all assets and desktop application:

```bash
# Option 1: Use the automated build script
bash scripts/build-release.sh

# Option 2: Manual step-by-step process
pnpm install                    # Install dependencies
pnpm run build:assets          # Copy PyScript, MicroPython, 3D models
pnpm run build:release         # Build optimized frontend
pnpm run tauri:build          # Build desktop application
```

#### Cross-Platform Builds

To build for multiple platforms:

```bash
# Automated cross-platform build
bash scripts/build-cross-platform.sh

# Manual cross-platform setup
rustup target add x86_64-unknown-linux-gnu    # Linux
rustup target add x86_64-pc-windows-gnu       # Windows
rustup target add x86_64-apple-darwin         # macOS Intel
rustup target add aarch64-apple-darwin        # macOS Apple Silicon
```

#### Build Outputs

**Web Build:**
- Output directory: `build/`
- Static files ready for web server deployment

**Desktop Build:**
- Output directory: `src-tauri/target/release/`
- **Linux**: `app` executable
- **macOS**: `bundle/macos/Adeeb Robot Controller.app`
- **Windows**: `app.exe`

**Platform-specific packages:**
- **Linux**: `.deb`, `.AppImage` packages
- **macOS**: `.dmg` installer
- **Windows**: `.msi` installer

#### Build Verification

```bash
# Verify build integrity
pnpm run verify:build
```

#### Build Troubleshooting

**Common Issues:**

1. **Missing assets**: Ensure `pnpm run build:assets` is run before building
2. **Rust compilation errors**: Update Rust toolchain with `rustup update`
3. **Platform-specific dependencies**: Install required system libraries (see Prerequisites section)
4. **Tauri configuration errors**: Check `src-tauri/tauri.conf.json` for valid configuration

### Environment Modes

The application supports three environment modes:

- **Development** (`pnpm dev`): Full debugging, hot reload, development tools
- **Production** (`pnpm build`): Optimized build with source maps
- **Release** (`pnpm build:release`): Maximum optimization, no debug info

Environment information is displayed in the status bar during development.

## Configuration

### Default Settings

- **Server Address**: `127.0.0.1:55000`
- **Default Robot Model**: Adeeb-D1000Z (Delta robot)
- **Simulation Mode**: Enabled by default for development

### Static UI Configuration (`ui-config.json`)

Frontend parameters are decoupled into [`static/ui-config.json`](./static/ui-config.json), which is copied directly to `build/ui-config.json` in production builds. Operators can edit this file in any text editor without recompiling:

- **Polling & Telemetry**:
  - `polling.initialTracking`: Start position tracking automatically on startup (`true` / `false`).
  - `polling.positionMs` / `positionDevMs`: Position tracking intervals.
  - `polling.statusTrackingMs` / `statusStaleTimeoutMs`: Controller status tracking cadence and stale timeout.
- **Command Timeouts**:
  - `commandTimeouts.defaultTimeoutMs`: Default API request timeout.
  - `commandTimeouts.motion`: Retry/wait time for robot physical motion.
  - `commandTimeouts.requestOperational`, `calibration`, `coeValue`, `coeMeta`, `ethercatReadTimeoutMs`.
- **Jog Panel Drawing & Interaction**:
  - `jog.drawing.canvasWidth`, `canvasHeight`, `tiltAngle`, `axisLength`, `mode`.
  - `jog.drawing.colors`: Linear (X, Y, Z) and rotary (RZ, RX, RY) axis colors.
  - `jog.drawing.axisPalette`: Cycle palette for joint axes.
  - `jog.stepSizes`: Step sizes for linear (mm) and angular (°) jog tabs.
  - `jog.defaults`: Initial active tab and step size.
- **3D Visualization**:
  - `visualization.enableInterpolation`: Motion interpolation toggle.
  - `visualization.useDraco`: Toggle Draco-compressed 3D models (`_draco.glb`) and `DRACOLoader` (`true` / `false`).
- **Display Units**:
  - `units.linear` and `units.angular`: Decimal precision, input step, and unit labels.

Editor validation and autocomplete are provided by [`static/ui-config.schema.json`](./static/ui-config.schema.json).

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

# Local Whisper voice commands

The header microphone control uses the ONNX export `onnx-community/distil-small.en` through Transformers.js. Audio is recorded and transcribed locally in the browser; no OpenAI API key or server transcription endpoint is required. The larger model is downloaded from Hugging Face on first use and cached by the browser.

## License

[License information to be added]
