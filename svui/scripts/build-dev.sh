#!/bin/bash
# Development build script

set -e

echo "🚀 Starting development build..."

# Step 1: Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Step 2: Copy assets
echo "📁 Copying assets..."
pnpm run build:assets

# Step 3: Start Tauri development mode
echo "🖥️ Starting Tauri development mode..."
pnpm run tauri:dev
