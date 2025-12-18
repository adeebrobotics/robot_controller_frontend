#!/bin/bash
# Main asset copying script

set -e  # Exit on error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

echo "🚀 Starting asset copying process..."

# Copy Pyodide runtime files
echo "Step 1: Copying Pyodide runtime files"
if ! bash "$SCRIPT_DIR/copy-pyodide.sh"; then
    echo "❌ Error: Failed to copy Pyodide runtime files"
    exit 1
fi

# Download essential Python packages for Pyodide
echo "Step 2: Downloading essential Python packages..."
if ! python3 "$SCRIPT_DIR/download-packages.py" micropip requests packaging; then
    echo "❌ Error: Failed to download Python packages"
    exit 1
fi

# Note: 3D models already exist in src/lib/assets/glb_files/ARC1000/
echo "Step 3: 3D models already in place at src/lib/assets/glb_files/ARC1000/"

echo ""
echo "✅ All assets copied successfully!"
echo ""
echo "Pyodide packages installed:"
echo "  - micropip (package installer)"
echo "  - requests (HTTP library)"
echo "  - packaging (version handling)"
echo ""
echo "To add more packages, run:"
echo "  python3 scripts/download-packages.py <package-name>"
