#!/bin/bash
# Main asset copying script

set -e

echo "🚀 Starting asset copying process..."

# Copy PyScript assets
echo "Step 1: PyScript assets"
bash scripts/copy-pyscript.sh

# Copy MicroPython assets
echo "Step 2: MicroPython assets"
bash scripts/copy-micropython.sh

# Note: 3D models already exist in src/lib/assets/glb_files/ARC1000/
echo "Step 3: 3D models already in place at src/lib/assets/glb_files/ARC1000/"

echo "✅ All assets copied successfully!"
