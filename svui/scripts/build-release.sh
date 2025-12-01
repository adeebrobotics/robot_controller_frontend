#!/bin/bash
# Production release build script

set -e

echo "🚀 Starting production build..."

# Step 1: Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Step 2: Copy assets
echo "📁 Copying assets..."
pnpm run build:assets

# Step 3: Build frontend
echo "🏗️ Building frontend..."
pnpm run build

# Step 4: Build Tauri application
echo "🖥️ Building Tauri application..."
pnpm run tauri:build

echo "✅ Production build completed!"
echo "📦 Output: src-tauri/target/release/"
