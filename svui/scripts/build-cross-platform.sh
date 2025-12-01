#!/bin/bash
# Cross-platform build script

set -e

echo "🚀 Building for multiple platforms..."

# Prepare build
echo "📦 Installing dependencies..."
pnpm install

echo "📁 Copying assets..."
pnpm run build:assets

echo "🏗️ Building frontend..."
pnpm run build

# Build for Linux
echo "🐧 Building for Linux..."
if command -v rustup &> /dev/null; then
  rustup target add x86_64-unknown-linux-gnu 2>/dev/null || true
  pnpm run tauri:build:linux
  echo "✅ Linux build completed"
else
  echo "⚠️ Rust not found, skipping Linux build"
fi

# Build for Windows (if on Linux with cross-compilation setup)
echo "🪟 Building for Windows..."
if rustup target list --installed | grep -q "x86_64-pc-windows-gnu"; then
  pnpm run tauri:build:windows
  echo "✅ Windows build completed"
else
  echo "⚠️ Windows target not available, skipping Windows build"
fi

# Build for macOS (if on macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
  echo "🍎 Building for macOS..."
  rustup target add x86_64-apple-darwin 2>/dev/null || true
  rustup target add aarch64-apple-darwin 2>/dev/null || true
  pnpm run tauri:build:macos
  echo "✅ macOS build completed"
else
  echo "⚠️ Not on macOS, skipping macOS build"
fi

echo "🎉 Cross-platform build process completed!"
echo "📦 Check src-tauri/target/release/bundle/ for platform-specific packages"
