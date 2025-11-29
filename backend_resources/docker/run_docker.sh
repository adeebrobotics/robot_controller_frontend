#!/bin/bash
set -euo pipefail
RUN_DIR="$(pwd)"
SVUI_DIR="../../svui"
SVUI_TARGET_DIR=$RUN_DIR/arc_controller/src/release/static

command -v pnpm &> /dev/null && echo "✓ pnpm found" || { echo "❌ ERROR: pnpm not found" >&2; exit 1; }
command -v docker &> /dev/null && echo "✓ docker found" || { echo "❌ ERROR: docker not found" >&2; exit 1; }
[ -d "$SVUI_DIR" ] || { echo "ERROR: SVUI directory not found: $SVUI_DIR" >&2; exit 1; }

cd "$SVUI_DIR" && pnpm run build:assets && pnpm build && [ -d "build" ] || { echo "ERROR: Build failed" >&2; exit 1; }
cd "$RUN_DIR"
[ -d "$(dirname "$SVUI_TARGET_DIR")" ] || { echo "ERROR: Target parent directory does not exist" >&2; exit 1; }

# echo " Downloading ARC from www.adeebrobotics.com..."
# curl -L -o arc_controller.zip https://drive.google.com/uc?export=download&id=153K7uBPmSuOlVaWKHJl0oBJbGYoDz_SA || { echo "ERROR: Failed to download ARC" >&2; exit 1; }
# unzip -o arc_controller.zip -d arc_controller/src/release || { echo "ERROR: Failed to unzip ARC" >&2; exit 1; }
# rm -f arc_controller.zip

rm -rf "$SVUI_TARGET_DIR" && cp -r "$SVUI_DIR/build" "$SVUI_TARGET_DIR" && [ -d "$SVUI_TARGET_DIR" ] || { echo "ERROR: Copy failed" >&2; exit 1; }
mkdir -p "$SVUI_TARGET_DIR/pyscript" && echo "SERVER_URL='http://localhost:5000'" > "$SVUI_TARGET_DIR/pyscript/SERVER.py" || { echo "ERROR: Failed to create SERVER.py" >&2; exit 1; }
docker build -t arc_tag . && echo "✓ Docker build successful" || { echo "ERROR: Docker build failed" >&2; exit 1; }
docker run --rm -i --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id --cap-add=sys_nice --ulimit rtprio=99 --ulimit memlock=-1 arc_tag
