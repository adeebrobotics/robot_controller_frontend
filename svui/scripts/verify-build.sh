#!/bin/bash
# Build verification script

set -e

echo "🧪 Verifying build setup and assets..."

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
  echo "❌ Error: Not in svui directory. Run from svui/ folder."
  exit 1
fi

# Verify node_modules exist
echo "📦 Checking dependencies..."
if [ ! -d "node_modules" ]; then
  echo "❌ node_modules not found. Run 'pnpm install' first."
  exit 1
fi

# Check PyScript source
echo "🔍 Checking PyScript source..."
if [ ! -d "node_modules/@pyscript/core/dist" ]; then
  echo "❌ PyScript source not found in node_modules"
  exit 1
else
  echo "✅ PyScript source found"
fi

# Check MicroPython source
echo "🔍 Checking MicroPython source..."
if [ ! -d "node_modules/@micropython/micropython-webassembly-pyscript" ]; then
  echo "❌ MicroPython source not found in node_modules"
  exit 1
else
  echo "✅ MicroPython source found"
fi

# Check 3D models
echo "🔍 Checking 3D models..."
if [ ! -d "src/lib/assets/glb_files/ARC1000" ]; then
  echo "❌ 3D models not found"
  exit 1
else
  echo "✅ 3D models found"
fi

# Test asset copying
echo "🧪 Testing asset copying..."
pnpm run build:assets

# Verify copied assets
echo "🔍 Verifying copied assets..."

# Check PyScript assets
if [ ! -f "static/pyscript/core.js" ]; then
  echo "❌ PyScript assets not copied correctly"
  exit 1
else
  echo "✅ PyScript assets verified"
fi

# Check MicroPython assets
if [ ! -f "static/micropython/micropython.wasm" ]; then
  echo "❌ MicroPython assets not copied correctly"
  exit 1
else
  echo "✅ MicroPython assets verified"
fi

# Test frontend build
echo "🧪 Testing frontend build..."
pnpm run build

# Verify build output
if [ ! -d "build" ]; then
  echo "❌ Frontend build failed - no build directory"
  exit 1
else
  echo "✅ Frontend build verified"
fi

# Check Tauri setup
echo "🔍 Checking Tauri setup..."
if [ ! -f "src-tauri/tauri.conf.json" ]; then
  echo "❌ Tauri configuration not found"
  exit 1
else
  echo "✅ Tauri configuration found"
fi

# Check Rust/Cargo
if command -v cargo &> /dev/null; then
  echo "✅ Rust/Cargo found"
else
  echo "⚠️ Rust/Cargo not found - Tauri builds will fail"
fi

echo ""
echo "🎉 Build verification completed successfully!"
echo ""
echo "Available commands:"
echo "  pnpm run build:assets     - Copy assets only"
echo "  pnpm run build:full       - Full production build"
echo "  pnpm run tauri:dev        - Development mode"
echo "  pnpm run tauri:build      - Production build"
echo ""
