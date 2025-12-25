#!/bin/bash
set -euo pipefail
RUN_DIR="$(pwd)"
SVUI_DIR="../../svui"
SVUI_TARGET_DIR=$RUN_DIR/arc_controller/src/release/static
ARC_RELEASE_DIR=$RUN_DIR/arc_controller/src/release
RUN_BUILD="true"
ARC_ZIP=""

# Parse flags
while [ $# -gt 0 ]; do
    case "$1" in
        --docker-only)
            RUN_BUILD="false"
            shift
            ;;
        --arczip=*)
            ARC_ZIP="${1#*=}"
            shift
            ;;
        -h|--help)
            echo "Usage: $0 [--docker-only] [--arczip=<path>]"
            echo "  --docker-only       Skip the build step"
            echo "  --arczip=<path>     Path to ARC controller zip file to extract"
            exit 0
            ;;
        *)
            echo "Unknown argument: $1" >&2
            exit 1
            ;;
    esac
done

command -v pnpm &> /dev/null && echo "✓ pnpm found" || { echo "❌ ERROR: pnpm not found" >&2; exit 1; }
command -v docker &> /dev/null && echo "✓ docker found" || { echo "❌ ERROR: docker not found" >&2; exit 1; }
[ -d "$SVUI_DIR" ] || { echo "ERROR: SVUI directory not found: $SVUI_DIR" >&2; exit 1; }

# Handle ARC zip file extraction if provided
if [ -n "$ARC_ZIP" ]; then
    echo "📦 Extracting ARC controller from: $ARC_ZIP"
    [ -f "$ARC_ZIP" ] || { echo "❌ ERROR: Zip file not found: $ARC_ZIP" >&2; exit 1; }
    command -v unzip &> /dev/null || { echo "❌ ERROR: unzip command not found" >&2; exit 1; }
    
    # Create release directory if it doesn't exist
    mkdir -p "$ARC_RELEASE_DIR"
    
    # Extract the zip file to the release directory
    unzip -o -q "$ARC_ZIP" -d "$ARC_RELEASE_DIR" || { echo "❌ ERROR: Failed to extract $ARC_ZIP" >&2; exit 1; }
    echo "✓ ARC controller extracted successfully"
fi

if [ "$RUN_BUILD" = "true" ]; then
    cd "$SVUI_DIR" && pnpm release && [ -d "build" ] || { echo "ERROR: Build failed" >&2; exit 1; }
fi
cd "$RUN_DIR"
[ -d "$(dirname "$SVUI_TARGET_DIR")" ] || { echo "ERROR: Target parent directory does not exist" >&2; exit 1; }

# echo " Downloading ARC from www.adeebrobotics.com..."
# curl -L -o arc_controller.zip https://drive.google.com/uc?export=download&id=153K7uBPmSuOlVaWKHJl0oBJbGYoDz_SA || { echo "ERROR: Failed to download ARC" >&2; exit 1; }
# unzip -o arc_controller.zip -d arc_controller/src/release || { echo "ERROR: Failed to unzip ARC" >&2; exit 1; }
# rm -f arc_controller.zip

rm -rf "$SVUI_TARGET_DIR" && cp -r "$SVUI_DIR/build" "$SVUI_TARGET_DIR" && [ -d "$SVUI_TARGET_DIR" ] || { echo "ERROR: Copy failed" >&2; exit 1; }
docker build -t arc_tag . && echo "✓ Docker build successful" || { echo "ERROR: Docker build failed" >&2; exit 1; }
docker run --rm -i --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id --cap-add=sys_nice --ulimit rtprio=99 --ulimit memlock=-1 arc_tag
