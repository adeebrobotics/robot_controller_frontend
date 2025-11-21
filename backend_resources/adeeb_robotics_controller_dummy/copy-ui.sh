#!/bin/bash
# Copy the built UI to the static directory for serving

SOURCE="../../svui/build"
DEST="static"

echo "Copying UI build from $SOURCE to $DEST..."

# Remove old static directory if it exists
if [ -d "$DEST" ]; then
    echo "Removing old $DEST directory..."
    rm -rf "$DEST"
fi

# Copy the build directory
if [ -d "$SOURCE" ]; then
    cp -r "$SOURCE" "$DEST"
    echo "✓ Successfully copied UI build to $DEST/"
    echo "  You can now run the server with: cargo run"
else
    echo "✗ Error: $SOURCE does not exist!"
    echo "  Please build the UI first: cd ../../svui && pnpm build"
    exit 1
fi
