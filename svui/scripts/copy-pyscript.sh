#!/bin/bash
# PyScript asset copying script

set -e

echo "📦 Copying PyScript assets..."

# Check if source exists
if [ ! -d "./node_modules/@pyscript/core/dist" ]; then
  echo "❌ Error: @pyscript/core/dist not found. Run 'pnpm install' first."
  exit 1
fi

# Create destination directory
mkdir -p ./static/pyscript

# Copy PyScript assets
cp -R ./node_modules/@pyscript/core/dist ./static/pyscript/dist

# Verify copy
if [ -f "./static/pyscript/dist/core.js" ]; then
  echo "✅ PyScript assets copied successfully"
else
  echo "❌ PyScript copy failed"
  exit 1
fi
