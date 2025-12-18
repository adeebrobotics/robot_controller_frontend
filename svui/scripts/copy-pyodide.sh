#!/bin/bash
# Copy Pyodide runtime files to static folder for production builds

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

SOURCE_DIR="$PROJECT_ROOT/node_modules/pyodide"
DEST_DIR="$PROJECT_ROOT/static/pyodide"

echo "📦 Copying Pyodide runtime files..."

# Check if source exists
if [ ! -d "$SOURCE_DIR" ]; then
    echo "❌ Error: $SOURCE_DIR not found"
    echo "Run 'pnpm install' first"
    exit 1
fi

# Create destination directory
mkdir -p "$DEST_DIR"

# Copy core runtime files
echo "Copying runtime files..."
cp "$SOURCE_DIR/pyodide.mjs" "$DEST_DIR/"
cp "$SOURCE_DIR/pyodide.asm.js" "$DEST_DIR/"
cp "$SOURCE_DIR/pyodide.asm.wasm" "$DEST_DIR/"
cp "$SOURCE_DIR/python_stdlib.zip" "$DEST_DIR/"
cp "$SOURCE_DIR/pyodide-lock.json" "$DEST_DIR/"

echo "✅ Pyodide runtime files copied successfully!"
