#!/bin/bash

# Script to copy arc.py from backend resources to public/pyscript directory

# Get the script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# Define paths
SRC_PATH="$ROOT_DIR/../backend_resources/adeeb_robotics_controller_backend/arc.py"
DEST_PATH="$ROOT_DIR/public/pyscript/arc.py"

echo "Copying arc.py from backend to pyscript directory..."
echo "Source: $SRC_PATH"
echo "Destination: $DEST_PATH"

# Ensure destination directory exists
mkdir -p "$(dirname "$DEST_PATH")"

# Copy the file
if cp "$SRC_PATH" "$DEST_PATH"; then
  echo "✅ File copied successfully!"
  exit 0
else
  echo "❌ Error copying file"
  exit 1
fi
