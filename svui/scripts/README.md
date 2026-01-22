# Build Scripts

This directory contains build automation scripts for the Adeeb Robot Controller Tauri application.

## Available Scripts

### 🚀 Primary Build Script (RECOMMENDED)
- **`build-and-release.sh`** - **Unified production release build** that handles everything:
  - Cleans previous build output
  - Installs dependencies
  - Copies Pyodide runtime + downloads Python packages
  - Updates SERVER.py configuration
  - Builds frontend (SvelteKit)

### Asset Management
- `copy-assets.sh` - Main asset copying script (copies Pyodide runtime + downloads essential packages)
- `copy-pyodide.sh` - Copy Pyodide runtime files to static/pyodide/
- `download-packages.py` - Download Python packages for local Pyodide (no CDN)

### Verification
- `verify-build.sh` - Verify build setup and test asset copying

### Legacy Scripts (Deprecated)
- `build-dev-legacy.sh` - Old development build script (references missing update-server-config.sh)
- `build-release-legacy.sh` - Old production build script (references missing update-server-config.sh)
- `build-cross-platform-legacy.sh` - Old multi-platform build script (references missing update-server-config.sh)

**Note:** Legacy scripts are kept for reference but should not be used. Use `build-and-release.sh` instead.

## Usage

### Quick Start - Production Release Build

**Recommended way to build for production:**

```bash
# Run the unified build script (handles everything automatically)
pnpm run release

# Or run the script directly:
bash scripts/build-and-release.sh

# Customize server URL with environment variable:
RELEASE_SERVER_URL=http://192.168.1.100:55000 pnpm run release
```

**What the unified build does:**
1. ✓ Cleans previous build output (build/, .svelte-kit/)
2. ✓ Installs/verifies dependencies
3. ✓ Copies Pyodide runtime files
4. ✓ Downloads essential Python packages (micropip, requests, packaging)
5. ✓ Updates SERVER.py with production URL
6. ✓ Builds frontend (SvelteKit → build/)

### Development Mode

For development (hot-reload):
```bash
# Verify everything is set up correctly
pnpm run verify:build

# Copy all assets and download essential Python packages (run once)
pnpm run build:assets

# Start development server
pnpm run dev
```

### Manual Asset Management

```bash
# Copy all assets and download essential packages (recommended)
bash scripts/copy-assets.sh

# Or run steps individually:
bash scripts/copy-pyodide.sh
python3 scripts/download-packages.py micropip requests packaging

# Add more Python packages:
python3 scripts/download-packages.py numpy pandas matplotlib
```

### Essential Python Packages

The build process automatically downloads these packages:
- **micropip** - Python package installer for Pyodide
- **requests** - HTTP library for making web requests
- **packaging** - Version handling and requirements parsing

These packages are downloaded to `static/pyodide/` during the build.

### Manual Script Usage
```bash
# RECOMMENDED: Unified production release build
bash scripts/build-and-release.sh

# Or individual steps for manual control:
bash scripts/copy-assets.sh                                      # Copy assets
echo "SERVER_URL='http://localhost:55000'" > static/pymodules/SERVER.py  # Update SERVER.py
pnpm run build                                                   # Build frontend
```

## Configuration

### SERVER.py Configuration

The `SERVER_URL` in `static/pymodules/SERVER.py` is automatically updated during the build process:

- **Default (production)**: `http://localhost:55000`
- **Custom URL**: Set via `RELEASE_SERVER_URL` environment variable
  ```bash
  RELEASE_SERVER_URL=http://192.168.1.100:55000 pnpm run release
  ```

### Build Options

Control the build process with environment variables:

- `RELEASE_SERVER_URL` - Set custom server URL (default: `http://localhost:55000`)

**Example:**
```bash
# Custom server URL
RELEASE_SERVER_URL=http://production-server:55000 pnpm run release
```

## Package.json Commands

The following npm/pnpm scripts are available:

**Primary Commands:**
- `pnpm run release` - **🚀 RECOMMENDED: Unified production release build (all-in-one)**
- `pnpm run dev` - Start development server with hot-reload
- `pnpm run build` - Build frontend only (no assets, no Tauri)

**Asset Management:**
- `pnpm run build:assets` - Copy all assets and download essential Python packages
- `pnpm run copy:pyodide` - Copy Pyodide runtime files only
- `pnpm run download:packages` - Download Python packages (requires package names as args)

**Verification:**
- `pnpm run verify:build` - Verify build setup and test asset copying

**Advanced:**
- `pnpm run build:release` - Frontend build with RELEASE_MODE flag
- `pnpm run preview` - Preview production build locally

## Asset Paths

- **Pyodide**: `node_modules/pyodide/` → `static/pyodide/` (runtime only, packages downloaded separately)
- **3D Models**: Already in `src/lib/assets/glb_files/Adeeb-D1000Z/`

### Pyodide Local Setup

The build automatically sets up Pyodide with essential packages:

**Automatic setup** (via `pnpm run build:assets`):
1. Copies Pyodide runtime from `node_modules/pyodide/` → `static/pyodide/`
2. Downloads essential packages: `micropip`, `requests`, `packaging`
3. All files stored in `static/pyodide/`

**Adding more packages:**
```bash
python3 scripts/download-packages.py numpy pandas matplotlib
```

**Package locations:**
- Runtime files: `static/pyodide/*.{mjs,wasm,zip,json}`
- Python packages: `static/pyodide/*.whl`

See [docs/PYODIDE_LOCAL_SETUP.md](PYODIDE_LOCAL_SETUP.md) for detailed documentation.

## Requirements

- Node.js (v18+) and pnpm
- Python 3.7+ (for download-packages.py)

## Build Output

After running `pnpm run release`, you'll find:

- **Frontend build**: `build/` directory
  - `build/index.html` - Main HTML entry
  - `build/_app/` - SvelteKit app bundles
  - `build/assets/` - Static assets
  - `build/pymodules/` - Python modules (including SERVER.py)
  - `build/pyodide/` - Pyodide runtime + packages

## Migration from Old Scripts

The old build scripts (`build-dev.sh`, `build-release.sh`, `build-cross-platform.sh`) have been renamed to `*-legacy.sh` because they referenced a non-existent `update-server-config.sh` script.

**Old workflow:**
```bash
bash scripts/build-release.sh  # ❌ Doesn't work (missing update-server-config.sh)
```

**New workflow:**
```bash
pnpm run release               # ✅ Works! Everything handled automatically
```

The unified `build-and-release.sh` script handles SERVER.py configuration internally, eliminating the need for the separate update-server-config.sh script.

## Notes

- All scripts include error handling and verification
- Assets are automatically copied during Tauri builds via `beforeBuildCommand`
- 3D models are already in place and don't need copying
- Cross-platform builds require appropriate Rust targets to be installed
