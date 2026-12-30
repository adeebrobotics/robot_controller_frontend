#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
CONTROLLER_DIR=$(cd -- "$SCRIPT_DIR/../.." && pwd)
ICON_SOURCE="$CONTROLLER_DIR/svui/static/adeeb_robotics_logo.png"

if ! command -v docker >/dev/null 2>&1; then
    printf 'Docker is required. Install Docker Engine before installing this launcher.\n' >&2
    exit 1
fi
if [[ ! -x "$SCRIPT_DIR/run_docker.sh" || ! -f "$SCRIPT_DIR/Dockerfile" || ! -f "$SCRIPT_DIR/Dockerfile.base" ]]; then
    printf 'Docker launcher files are missing from %s\n' "$SCRIPT_DIR" >&2
    exit 1
fi
if [[ ! -f "$ICON_SOURCE" ]]; then
    printf 'Application icon not found: %s\n' "$ICON_SOURCE" >&2
    exit 1
fi

DATA_HOME=${XDG_DATA_HOME:-"$HOME/.local/share"}
ICON_FILE="$DATA_HOME/icons/adeeb_robotics_controller.png"
MENU_ENTRY="$DATA_HOME/applications/adeeb-robotics-controller.desktop"
DESKTOP_DIR="$HOME/Desktop"
if command -v xdg-user-dir >/dev/null 2>&1; then
    configured_desktop_dir=$(xdg-user-dir DESKTOP 2>/dev/null || true)
    if [[ -n "$configured_desktop_dir" ]]; then
        DESKTOP_DIR=$configured_desktop_dir
    fi
fi
DESKTOP_SHORTCUT="$DESKTOP_DIR/Adeeb Robotics Controller.desktop"

install -D -m 644 "$ICON_SOURCE" "$ICON_FILE"
install -d "$(dirname -- "$MENU_ENTRY")" "$DESKTOP_DIR"
printf '[Desktop Entry]\nType=Application\nName=Adeeb Robotics Controller\nComment=Start the robot controller in Docker\nExec=/bin/bash "%s/launch-desktop.sh"\nPath=%s\nIcon=%s\nTerminal=true\nCategories=Development;Utility;\nStartupNotify=true\n' \
    "$SCRIPT_DIR" "$SCRIPT_DIR" "$ICON_FILE" > "$MENU_ENTRY"
chmod 755 "$MENU_ENTRY"
install -D -m 755 "$MENU_ENTRY" "$DESKTOP_SHORTCUT"

if command -v gio >/dev/null 2>&1; then
    gio set "$DESKTOP_SHORTCUT" metadata::trusted true 2>/dev/null || true
fi
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$(dirname -- "$MENU_ENTRY")" >/dev/null 2>&1 || true
fi

printf 'Installed application menu entry: %s\n' "$MENU_ENTRY"
printf 'Installed desktop shortcut: %s\n' "$DESKTOP_SHORTCUT"