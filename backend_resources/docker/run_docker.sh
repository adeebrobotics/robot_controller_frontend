#!/bin/bash
set -euo pipefail

# Default configuration
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
RUN_DIR="$SCRIPT_DIR"
SVUI_DIR="$RUN_DIR/../../svui"
cd "$RUN_DIR"
SVUI_TARGET_DIR=$RUN_DIR/arc_controller/src/release/static
ARC_RELEASE_DIR=$RUN_DIR/arc_controller/src/release
BUILD_SVUI="false"
RUN_ONLY="false"
ARC_ZIP=""
CONFIG_FILE="config_files/delta_config.yml"
DOCKER_TAG="arc:latest"

# Parse command-line arguments
parse_args() {
    while [ $# -gt 0 ]; do
        case "$1" in
            --build-svui)
                BUILD_SVUI="true"
                shift
                ;;
            --run-only)
                RUN_ONLY="true"
                shift
                ;;
            --config)
                if [ $# -lt 2 ] || [ -z "$2" ] || [[ "$2" == -* ]]; then
                    echo "❌ ERROR: --config requires a config file path" >&2
                    exit 1
                fi
                CONFIG_FILE="$2"
                shift 2
                ;;
            --config=*)
                CONFIG_FILE="${1#*=}"
                if [ -z "$CONFIG_FILE" ]; then
                    echo "❌ ERROR: --config requires a config file path" >&2
                    exit 1
                fi
                shift
                ;;
            --arczip=*)
                ARC_ZIP="${1#*=}"
                shift
                ;;
            -t|--tag)
                if [ $# -lt 2 ]; then
                    echo "❌ ERROR: --tag requires a value" >&2
                    exit 1
                fi
                DOCKER_TAG="$2"
                shift 2
                ;;
            --tag=*)
                DOCKER_TAG="${1#*=}"
                shift
                ;;
            -h|--help)
                echo "Usage: $0 [OPTIONS]"
                echo ""
                echo "Options:"
                echo "  --build-svui        Build svui with pnpm release (default: skip)"
                echo "  --run-only          Skip build/copy, only run existing container"
                echo "  --config <path>     Controller config path (default: config_files/delta_config.yml)"
                echo "  --arczip=<path>     Path to ARC controller zip file to extract"
                echo "  -t, --tag <name>    Docker image tag (default: arc:latest)"
                echo "  -h, --help          Show this help message"
                echo ""
                echo "Examples:"
                echo "  $0                           # Copy existing svui build and run"
                echo "  $0 --build-svui              # Build svui, then run"
                echo "  $0 --tag arc:dev             # Use custom tag"
                echo "  $0 --config config_files/scara_config.yml"
                echo "  $0 --run-only --config=config_files/demo_stand_config.yml"
                echo "  $0 --run-only                # Just run container"
                exit 0
                ;;
            *)
                echo "Unknown argument: $1" >&2
                echo "Use -h or --help for usage information" >&2
                exit 1
                ;;
        esac
    done
}

# Check for required dependencies
check_dependencies() {
    local missing_deps=()

    if [ "$BUILD_SVUI" = "true" ]; then
        command -v pnpm &> /dev/null || missing_deps+=("pnpm")
    fi

    command -v docker &> /dev/null || missing_deps+=("docker")

    if [ -n "$ARC_ZIP" ]; then
        command -v unzip &> /dev/null || missing_deps+=("unzip")
    fi

    if [ ${#missing_deps[@]} -gt 0 ]; then
        echo "❌ Missing dependencies: ${missing_deps[*]}" >&2
        exit 1
    fi
}

# Extract ARC controller from zip file
extract_arc_controller() {
    if [ -z "$ARC_ZIP" ]; then
        return 0
    fi
    
    echo "📦 Extracting ARC controller..."
    
    if [ ! -f "$ARC_ZIP" ]; then
        echo "❌ ERROR: Zip file not found: $ARC_ZIP" >&2
        exit 1
    fi
    
    mkdir -p "$ARC_RELEASE_DIR"
    unzip -o -q "$ARC_ZIP" -d "$ARC_RELEASE_DIR" || {
        echo "❌ ERROR: Failed to extract $ARC_ZIP" >&2
        exit 1
    }
    
    echo "📦 Extracted"
}

# Build svui with pnpm release
build_svui() {
    if [ "$BUILD_SVUI" = "false" ]; then
        echo "⏭️  Skipping svui build"
        return 0
    fi

    echo "🔨 Building svui..."

    if [ ! -d "$SVUI_DIR" ]; then
        echo "❌ ERROR: SVUI directory not found: $SVUI_DIR" >&2
        exit 1
    fi

    (cd "$SVUI_DIR" && pnpm release) || {
        echo "❌ ERROR: pnpm release failed" >&2
        exit 1
    }

    if [ ! -d "$SVUI_DIR/build" ]; then
        echo "❌ ERROR: Build directory not created" >&2
        exit 1
    fi
}

# Copy svui build to static directory
copy_svui_build() {
    echo "📋 Syncing svui build..."

    if [ ! -d "$SVUI_DIR/build" ]; then
        echo "❌ ERROR: SVUI build directory not found: $SVUI_DIR/build" >&2
        echo "   Run with --build-svui to build first" >&2
        exit 1
    fi
    
    if [ ! -d "$(dirname "$SVUI_TARGET_DIR")" ]; then
        echo "❌ ERROR: Target parent directory does not exist" >&2
        exit 1
    fi
    
    rm -rf "$SVUI_TARGET_DIR"
    cp -r "$SVUI_DIR/build" "$SVUI_TARGET_DIR" || {
        echo "❌ ERROR: Failed to copy svui build" >&2
        exit 1
    }
}

# Build base image if it doesn't exist
ensure_base_image() {
    if ! docker image inspect arc_base:latest &> /dev/null; then
        echo "🏗️  Building base image (first time only)..."
        docker build -f Dockerfile.base -t arc_base:latest . || {
            echo "❌ ERROR: Base image build failed" >&2
            exit 1
        }
    fi
}

# Build Docker image
build_docker_image() {
    ensure_base_image
    echo "🐳 Building image: $DOCKER_TAG"

    docker build -t "$DOCKER_TAG" . || {
        echo "❌ ERROR: Docker build failed" >&2
        exit 1
    }
}

# Run Docker container
run_docker_container() {
    echo "🚀 Running container: $DOCKER_TAG"

    docker run --rm -i \
        --network host \
        --privileged \
        -v /sys/class/dmi/id:/sys/class/dmi/id \
        --cap-add=sys_nice \
        --ulimit rtprio=99 \
        --ulimit memlock=-1 \
        "$DOCKER_TAG" \
        "$CONFIG_FILE"
}

# Main execution flow
main() {
    parse_args "$@"

    if [ "$RUN_ONLY" = "true" ]; then
        check_dependencies
        run_docker_container
        exit 0
    fi

    # Full build/copy/run workflow
    check_dependencies
    extract_arc_controller
    build_svui
    copy_svui_build
    build_docker_image
    run_docker_container
}

# Run main function with all arguments
main "$@"
