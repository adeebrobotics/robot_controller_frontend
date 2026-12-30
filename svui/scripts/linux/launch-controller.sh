#!/usr/bin/env bash
set -euo pipefail

controller=${1:?Controller binary path is required}
config_dir=${2:?Configuration directory is required}

show_error() {
    if command -v zenity >/dev/null 2>&1; then
        zenity --error --text="$1" 2>/dev/null || true
    elif command -v kdialog >/dev/null 2>&1; then
        kdialog --error "$1" 2>/dev/null || true
    else
        printf '%s\n' "$1" >&2
    fi
}

if command -v zenity >/dev/null 2>&1; then
    config=$(zenity --file-selection \
        --title='Select robot controller configuration' \
        --filename="$config_dir/" \
        --file-filter='YAML configuration | *.yml *.yaml') || exit 0
elif command -v kdialog >/dev/null 2>&1; then
    config=$(kdialog --getopenfilename "$config_dir" '*.yml *.yaml|YAML configuration') || exit 0
else
    show_error 'Install zenity or kdialog to select a controller configuration.'
    exit 1
fi

if [[ ! -f "$config" ]]; then
    show_error 'The selected configuration file does not exist.'
    exit 1
fi

if ! command -v pkexec >/dev/null 2>&1; then
    show_error 'pkexec is required to launch the controller with the required system permissions.'
    exit 1
fi

app_dir=$(dirname -- "$controller")
pkexec /bin/bash -c 'cd -- "$1" && exec "$2" "$3"' \
    adeeb-controller "$app_dir" "$controller" "$config" &
controller_pid=$!

for _ in {1..100}; do
    if (echo >/dev/tcp/127.0.0.1/55000) >/dev/null 2>&1; then
        if command -v xdg-open >/dev/null 2>&1; then
            xdg-open http://127.0.0.1:55000 >/dev/null 2>&1 &
        fi
        break
    fi
    if ! kill -0 "$controller_pid" 2>/dev/null; then
        wait "$controller_pid" || true
        exit 1
    fi
    sleep 0.1
done

wait "$controller_pid"