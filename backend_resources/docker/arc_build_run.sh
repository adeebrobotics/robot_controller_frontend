#!/usr/bin/env bash
set -euo pipefail

print_usage() {
  cat <<'EOF'
arc_build_run.sh - Build and run the ARC controller Docker image (Bash only)

Usage:
  ./arc_build_run.sh -l <label> [-x <app_executable.zip>]

Options:
  -l <label>            Required. Image label/tag suffix, e.g. 0.0.7 → arc_0.0.7
  -x <app.zip>          Optional. Path to ZIP to extract into arc_controller/src/release before build
  -h, --help            Show this help and exit

Notes:
  - Run with Bash. Requires Docker installed. 'unzip' is needed only if -x is used.
  - This script operates relative to its own directory (the Docker build context).

Examples:
  ./arc_build_run.sh -l 0.0.7
  ./arc_build_run.sh -l 0.0.7 -x /path/to/app_executable.zip
EOF
}

if [[ ${1:-} == "-h" || ${1:-} == "--help" ]]; then
  print_usage
  exit 0
fi

label=""
zip_path=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    -l)
      [[ $# -ge 2 ]] || { echo "Error: -l requires a value"; exit 1; }
      label="$2"; shift 2 ;;
    -x)
      [[ $# -ge 2 ]] || { echo "Error: -x requires a path to a zip file"; exit 1; }
      zip_path="$2"; shift 2 ;;
    -h|--help)
      print_usage; exit 0 ;;
    *)
      echo "Unknown option: $1"; echo; print_usage; exit 1 ;;
  esac
done

[[ -n "${label}" ]] || { echo "Usage error: -l <label> is required"; echo; print_usage; exit 1; }

# Resolve directories relative to this script (expected to reside in backend_resources/docker)
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
docker_dir="$script_dir"
release_dir="${docker_dir}/arc_controller/src/release"

if [[ -n "${zip_path}" ]]; then
  echo "[INFO] Preparing release from ZIP: ${zip_path}"
  [[ -f "${zip_path}" ]] || { echo "Error: zip file not found: ${zip_path}"; exit 1; }
  command -v unzip >/dev/null 2>&1 || { echo "Error: 'unzip' is required to use -x"; exit 1; }
  mkdir -p "${release_dir}"
  unzip -o -q "${zip_path}" -d "${release_dir}"
fi

echo "[INFO] Building image: arc_${label}"
cd "${docker_dir}"
docker build -t "arc_${label}" .

echo "[INFO] Running container: arc_${label}"
docker run --rm -t --network host --privileged -v /sys/class/dmi/id:/sys/class/dmi/id "arc_${label}"

echo "[INFO] Done."


