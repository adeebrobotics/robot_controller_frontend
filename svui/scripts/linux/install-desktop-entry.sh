#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
    printf 'Usage: %s /path/to/adeeb_robotics_controller [/path/to/config_files]\n' "$0" >&2
    exit 2
fi

controller=$(readlink -f -- "$1")
if [[ ! -x "$controller" ]]; then
    printf 'Controller binary is missing or not executable: %s\n' "$controller" >&2
    exit 1
fi

app_dir=$(dirname -- "$controller")
config_dir=$(readlink -f -- "${2:-$app_dir/config_files}")
if [[ ! -d "$config_dir" ]]; then
    printf 'Configuration directory does not exist: %s\n' "$config_dir" >&2
    exit 1
fi

if ! command -v zenity >/dev/null 2>&1 && ! command -v kdialog >/dev/null 2>&1; then
    printf 'Install zenity or kdialog to provide the configuration picker.\n' >&2
    exit 1
fi
if ! command -v pkexec >/dev/null 2>&1; then
    printf 'Install pkexec (polkit) to launch the controller with required permissions.\n' >&2
    exit 1
fi

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
ui_root=$(cd -- "$script_dir/../.." && pwd)
icon_source="$ui_root/static/adeeb_robotics_logo.png"
if [[ ! -f "$icon_source" ]]; then
    printf 'Application icon not found: %s\n' "$icon_source" >&2
    exit 1
fi

data_home=${XDG_DATA_HOME:-"$HOME/.local/share"}
bin_dir="$HOME/.local/bin"
icon_file="$data_home/icons/adeeb_robotics_controller.png"
desktop_file="$data_home/applications/adeeb-robotics-controller.desktop"
launcher="$bin_dir/adeeb-robotics-controller-launcher"
desktop_dir="$HOME/Desktop"
if command -v xdg-user-dir >/dev/null 2>&1; then
    configured_desktop_dir=$(xdg-user-dir DESKTOP 2>/dev/null || true)
    if [[ -n "$configured_desktop_dir" ]]; then
        desktop_dir=$configured_desktop_dir
    fi
fi
desktop_shortcut="$desktop_dir/Adeeb Robotics Controller.desktop"
bash_path=$(command -v bash)

install -D -m 755 "$script_dir/launch-controller.sh" "$launcher"
install -D -m 644 "$icon_source" "$icon_file"
install -d "$(dirname -- "$desktop_file")"
install -d "$desktop_dir"
printf '[Desktop Entry]\nType=Application\nName=Adeeb Robotics Controller\nComment=Start the robot controller and web interface\nExec=%s "%s" "%s" "%s"\nIcon=%s\nTerminal=false\nCategories=Development;Utility;\nStartupNotify=true\n' \
    "$bash_path" "$launcher" "$controller" "$config_dir" "$icon_file" \
    > "$desktop_file"
chmod 755 "$desktop_file"
install -D -m 755 "$desktop_file" "$desktop_shortcut"
if command -v gio >/dev/null 2>&1; then
    gio set "$desktop_shortcut" metadata::trusted true 2>/dev/null || true
fi

if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$(dirname -- "$desktop_file")" >/dev/null 2>&1 || true
fi

printf 'Installed application menu entry: %s\n' "$desktop_file"
printf 'Installed desktop shortcut: %s\n' "$desktop_shortcut"
printf 'Launch Adeeb Robotics Controller from your desktop application menu.\n'