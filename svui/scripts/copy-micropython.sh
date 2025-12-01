#!/bin/bash
# MicroPython asset copying script

set -e

echo "📦 Copying MicroPython assets..."

# Check if source exists
if [ ! -d "./node_modules/@micropython/micropython-webassembly-pyscript" ]; then
  echo "❌ Error: @micropython/micropython-webassembly-pyscript not found. Run 'pnpm install' first."
  exit 1
fi

# Create destination directory
mkdir -p ./static/micropython

# Copy MicroPython assets (corrected path - no /dist subdirectory)
cp -R ./node_modules/@micropython/micropython-webassembly-pyscript/* ./static/micropython/

# Verify copy
if [ -f "./static/micropython/micropython.wasm" ]; then
  echo "✅ MicroPython assets copied successfully"
else
  echo "❌ MicroPython copy failed"
  exit 1
fi
