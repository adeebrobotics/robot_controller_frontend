#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
cd "$SCRIPT_DIR"

./run_docker.sh "$@" &
run_pid=$!
trap 'kill -INT "$run_pid" 2>/dev/null || true' INT TERM

browser_opened=false
while kill -0 "$run_pid" 2>/dev/null; do
    if [[ "$browser_opened" == false ]] && (echo >/dev/tcp/127.0.0.1/55000) >/dev/null 2>&1; then
        if command -v xdg-open >/dev/null 2>&1; then
            xdg-open http://127.0.0.1:55000 >/dev/null 2>&1 &
        fi
        browser_opened=true
    fi
    sleep 0.5
done

wait "$run_pid"