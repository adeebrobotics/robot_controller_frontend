# Build Scripts

This directory contains build automation scripts for the Adeeb Robot Controller Tauri application.

## Available Scripts

### Asset Management
- `copy-assets.sh` - Main asset copying script (calls all other copy scripts)
- `copy-pyscript.sh` - Copy PyScript assets from node_modules to static/
- `copy-micropython.sh` - Copy MicroPython assets from node_modules to static/

### Build Scripts
- `build-dev.sh` - Development build with Tauri dev mode
- `build-release.sh` - Production release build
- `build-cross-platform.sh` - Multi-platform builds (Linux, Windows, macOS)

### Verification
- `verify-build.sh` - Verify build setup and test asset copying

## Usage

### Quick Start
```bash
# Verify everything is set up correctly
pnpm run verify:build

# Development mode
pnpm run tauri:dev

# Production build
pnpm run build:full
```

### Manual Script Usage
```bash
# Copy assets only
bash scripts/copy-assets.sh

# Development build
bash scripts/build-dev.sh

# Production build
bash scripts/build-release.sh

# Cross-platform build
bash scripts/build-cross-platform.sh
```

## Package.json Commands

The following npm/pnpm scripts are available:

- `pnpm run build:assets` - Copy all assets
- `pnpm run copy:pyscript` - Copy PyScript assets only
- `pnpm run copy:micropython` - Copy MicroPython assets only
- `pnpm run build:full` - Complete production build
- `pnpm run tauri:dev` - Start Tauri development mode
- `pnpm run tauri:build` - Build Tauri application
- `pnpm run tauri:build:linux` - Build for Linux
- `pnpm run tauri:build:windows` - Build for Windows
- `pnpm run tauri:build:macos` - Build for macOS
- `pnpm run verify:build` - Verify build setup

## Asset Paths

### Corrected Paths (Fixed from Documentation)
- **PyScript**: `node_modules/@pyscript/core/dist/` → `static/pyscript/`
- **MicroPython**: `node_modules/@micropython/micropython-webassembly-pyscript/` → `static/micropython/`
- **3D Models**: Already in `src/lib/assets/glb_files/ARC1000/`

## Requirements

- Node.js and pnpm
- Rust and Cargo (for Tauri builds)
- Platform-specific dependencies for cross-compilation

## Notes

- All scripts include error handling and verification
- Assets are automatically copied during Tauri builds via `beforeBuildCommand`
- 3D models are already in place and don't need copying
- Cross-platform builds require appropriate Rust targets to be installed
