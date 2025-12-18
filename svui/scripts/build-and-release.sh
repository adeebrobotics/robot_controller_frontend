#!/bin/bash
# Unified Production Release Build Script
# Combines all release steps: build, assets, pyodide, packages, SERVER.py update, and cleanup

set -e  # Exit on any error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
SERVER_URL_PROD="${RELEASE_SERVER_URL:-http://127.0.0.1:5000}"

# ============================================================================
# UTILITY FUNCTIONS
# ============================================================================

log_step() {
    echo ""
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}$1${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
}

log_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

log_success() {
    echo -e "${GREEN}✓${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

log_error() {
    echo -e "${RED}✗${NC} $1"
}

# ============================================================================
# UPDATE SERVER.PY CONFIGURATION
# ============================================================================

update_server_config() {
    local server_url="$1"
    local server_file="$PROJECT_ROOT/static/pymodules/SERVER.py"
    
    log_step "STEP 4: Configuring SERVER.py for production"
    
    if [ ! -f "$server_file" ]; then
        log_error "SERVER.py not found at: $server_file"
        exit 1
    fi
    
    log_info "Setting SERVER_URL='$server_url'"
    echo "SERVER_URL='$server_url'" > "$server_file"
    
    log_success "SERVER.py updated successfully"
    cat "$server_file"
}

# ============================================================================
# MAIN BUILD PROCESS
# ============================================================================

main() {
    cd "$PROJECT_ROOT"
    
    echo ""
    echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                                                               ║${NC}"
    echo -e "${GREEN}║         🚀  UNIFIED PRODUCTION RELEASE BUILD  🚀              ║${NC}"
    echo -e "${GREEN}║                                                               ║${NC}"
    echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    log_info "Project: $(basename $PROJECT_ROOT)"
    log_info "Build time: $(date '+%Y-%m-%d %H:%M:%S')"
    log_info "Server URL: $SERVER_URL_PROD"
    echo ""
    
    # ========================================================================
    # STEP 1: Clean previous build output
    # ========================================================================
    log_step "STEP 1: Cleaning previous build output"
    
    if [ -d "$PROJECT_ROOT/build" ]; then
        log_info "Removing old build directory..."
        rm -rf "$PROJECT_ROOT/build"
        log_success "Build directory cleaned"
    else
        log_info "No previous build directory found (skipping)"
    fi
    
    if [ -d "$PROJECT_ROOT/.svelte-kit" ]; then
        log_info "Removing SvelteKit cache..."
        rm -rf "$PROJECT_ROOT/.svelte-kit"
        log_success "SvelteKit cache cleaned"
    fi
    
    # ========================================================================
    # STEP 2: Install dependencies
    # ========================================================================
    log_step "STEP 2: Installing dependencies"
    
    if [ ! -d "$PROJECT_ROOT/node_modules" ]; then
        log_info "node_modules not found, running pnpm install..."
        pnpm install
        log_success "Dependencies installed"
    else
        log_info "node_modules exists, verifying installation..."
        pnpm install --frozen-lockfile 2>/dev/null || pnpm install
        log_success "Dependencies verified"
    fi
    
    # ========================================================================
    # STEP 3: Copy assets (Pyodide + download packages)
    # ========================================================================
    log_step "STEP 3: Copying assets (Pyodide runtime + Python packages)"
    
    log_info "Running copy-assets.sh..."
    bash "$SCRIPT_DIR/copy-assets.sh"
    
    log_success "Assets copied successfully"
    
    # ========================================================================
    # STEP 4: Update SERVER.py configuration
    # ========================================================================
    update_server_config "$SERVER_URL_PROD"
    
    # ========================================================================
    # STEP 5: Build frontend (SvelteKit)
    # ========================================================================
    log_step "STEP 5: Building frontend (SvelteKit)"
    
    log_info "Running production build..."
    NODE_ENV=production RELEASE_MODE=true pnpm run build
    
    log_success "Frontend build completed"
    
    # Verify build output
    if [ ! -d "$PROJECT_ROOT/build" ]; then
        log_error "Build directory not created! Build may have failed."
        exit 1
    fi
    
    # ========================================================================
    # FINAL: Summary and cleanup
    # ========================================================================
    log_step "BUILD SUMMARY"
    
    echo ""
    log_success "Production release build completed successfully!"
    echo ""
    echo -e "${BLUE}Build Artifacts:${NC}"
    echo -e "  ${GREEN}✓${NC} Frontend build:        ${BLUE}build/${NC}"
    
    echo ""
    echo -e "${BLUE}Configuration:${NC}"
    echo -e "  ${GREEN}✓${NC} SERVER_URL:            ${YELLOW}$SERVER_URL_PROD${NC}"
    echo -e "  ${GREEN}✓${NC} Pyodide runtime:       ${BLUE}build/pyodide/${NC}"
    echo -e "  ${GREEN}✓${NC} Python modules:        ${BLUE}build/pymodules/${NC}"
    
    echo ""
    echo -e "${BLUE}Build Statistics:${NC}"
    
    if [ -d "$PROJECT_ROOT/build" ]; then
        BUILD_SIZE=$(du -sh "$PROJECT_ROOT/build" 2>/dev/null | cut -f1 || echo "unknown")
        HTML_COUNT=$(find "$PROJECT_ROOT/build" -name "*.html" 2>/dev/null | wc -l || echo "0")
        JS_COUNT=$(find "$PROJECT_ROOT/build" -name "*.js" -o -name "*.mjs" 2>/dev/null | wc -l || echo "0")
        WHL_COUNT=$(find "$PROJECT_ROOT/build/pyodide" -name "*.whl" 2>/dev/null | wc -l || echo "0")
        
        echo -e "  ${GREEN}✓${NC} Build size:            ${YELLOW}$BUILD_SIZE${NC}"
        echo -e "  ${GREEN}✓${NC} HTML files:            ${YELLOW}$HTML_COUNT${NC}"
        echo -e "  ${GREEN}✓${NC} JavaScript files:      ${YELLOW}$JS_COUNT${NC}"
        echo -e "  ${GREEN}✓${NC} Python packages:       ${YELLOW}$WHL_COUNT${NC}"
    fi
    
    echo ""
    echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${GREEN}║                    ✅  BUILD COMPLETE  ✅                     ║${NC}"
    echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    
    log_info "To preview the build locally:"
    echo -e "  ${YELLOW}cd $PROJECT_ROOT && pnpm run preview${NC}"
    echo ""
    log_info "To customize the server URL, set RELEASE_SERVER_URL:"
    echo -e "  ${YELLOW}RELEASE_SERVER_URL=http://192.168.1.100:5000 bash scripts/build-and-release.sh${NC}"
    echo ""
}

# ============================================================================
# SCRIPT EXECUTION
# ============================================================================

# Trap errors
trap 'log_error "Build failed at line $LINENO. Exit code: $?"; exit 1' ERR

# Run main build process
main

exit 0
