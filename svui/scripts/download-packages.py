#!/usr/bin/env python3
"""
Download Pyodide packages from CDN based on lockfile
Usage: python3 scripts/download-packages.py requests numpy pandas
"""
import ssl
import json
import sys
import urllib.request
import hashlib
from pathlib import Path


try:
    _create_unverified_https_context = ssl._create_unverified_context
except AttributeError:
    pass
else:
    ssl._create_default_https_context = _create_unverified_https_context

# Paths
SCRIPT_DIR = Path(__file__).parent
PROJECT_ROOT = SCRIPT_DIR.parent
LOCKFILE = PROJECT_ROOT / "node_modules/pyodide/pyodide-lock.json"
DEST_DIR = PROJECT_ROOT / "static/pyodide"  # Changed from static/pyodide/full
CDN_BASE = "https://cdn.jsdelivr.net/pyodide/v0.29.0/full"

# Colors
RED = '\033[0;31m'
GREEN = '\033[0;32m'
YELLOW = '\033[1;33m'
BLUE = '\033[0;34m'
NC = '\033[0m'

def load_lockfile():
    """Load pyodide-lock.json"""
    with open(LOCKFILE, 'r') as f:
        return json.load(f)

def verify_sha256(filepath, expected_hash):
    """Verify file SHA256"""
    sha256 = hashlib.sha256()
    with open(filepath, 'rb') as f:
        for chunk in iter(lambda: f.read(8192), b''):
            sha256.update(chunk)
    actual = sha256.hexdigest()
    return actual == expected_hash, actual

def download_file(url, dest_path):
    """Download a file with progress"""
    try:
        with urllib.request.urlopen(url) as response:
            total_size = int(response.headers.get('content-length', 0))
            with open(dest_path, 'wb') as f:
                downloaded = 0
                while True:
                    chunk = response.read(8192)
                    if not chunk:
                        break
                    f.write(chunk)
                    downloaded += len(chunk)
        return True
    except Exception as e:
        print(f"{RED}Error: {e}{NC}")
        return False

def download_package(lockfile, package_name, downloaded_set):
    """Download a package and its dependencies recursively"""
    
    # Skip if already processed
    if package_name in downloaded_set:
        return True
    
    packages = lockfile.get('packages', {})
    if package_name not in packages:
        print(f"{RED}❌ Package '{package_name}' not found in lockfile{NC}")
        return False
    
    pkg = packages[package_name]
    filename = pkg.get('file_name')
    sha256_hash = pkg.get('sha256')
    deps = pkg.get('depends', [])
    
    # Download dependencies first
    for dep in deps:
        if not download_package(lockfile, dep, downloaded_set):
            return False
    
    # Check if already exists
    dest_file = DEST_DIR / filename
    if dest_file.exists():
        print(f"{YELLOW}⊙{NC} {package_name} (already exists)")
        downloaded_set.add(package_name)
        return True
    
    # Download
    url = f"{CDN_BASE}/{filename}"
    print(f"{BLUE}↓{NC} Downloading {package_name}...")
    print(f"  {url}")
    
    if not download_file(url, dest_file):
        dest_file.unlink(missing_ok=True)
        return False
    
    # Verify
    if sha256_hash:
        is_valid, actual = verify_sha256(dest_file, sha256_hash)
        if is_valid:
            print(f"{GREEN}✓{NC} {package_name} verified")
        else:
            print(f"{RED}❌ SHA256 mismatch!{NC}")
            print(f"  Expected: {sha256_hash}")
            print(f"  Actual:   {actual}")
            dest_file.unlink()
            return False
    else:
        print(f"{GREEN}✓{NC} {package_name} downloaded")
    
    downloaded_set.add(package_name)
    return True

def main():
    if len(sys.argv) < 2:
        print(f"{YELLOW}Usage: {sys.argv[0]} <package1> [package2] ...{NC}")
        print("\nExample: python3 scripts/download-packages.py requests")
        sys.exit(1)
    
    print(f"{BLUE}📦 Pyodide Package Downloader{NC}")
    print("=" * 40)
    
    # Check lockfile
    if not LOCKFILE.exists():
        print(f"{RED}❌ Lockfile not found: {LOCKFILE}{NC}")
        print("Run 'pnpm install' first")
        sys.exit(1)
    
    # Create directories
    DEST_DIR.mkdir(parents=True, exist_ok=True)
    
    # Copy lockfile
    print(f"{YELLOW}📋 Copying lockfile...{NC}")
    import shutil
    shutil.copy(LOCKFILE, PROJECT_ROOT / "static/pyodide/pyodide-lock.json")
    print(f"{GREEN}✓{NC} Lockfile copied\n")
    
    # Load lockfile
    lockfile = load_lockfile()
    
    # Download packages
    print(f"{BLUE}📥 Downloading packages and dependencies...{NC}\n")
    
    downloaded_set = set()
    success = True
    
    for package_name in sys.argv[1:]:
        print(f"{YELLOW}━━━ Processing: {package_name} ━━━{NC}")
        if not download_package(lockfile, package_name, downloaded_set):
            success = False
        print()
    
    # Summary
    whl_count = len(list(DEST_DIR.glob("*.whl")))
    print(f"{GREEN}{'✅ Complete!' if success else '⚠ Completed with errors'}{NC}")
    print("=" * 40)
    print(f"Downloaded: {GREEN}{whl_count}{NC} wheel files")
    print(f"Location: {BLUE}{DEST_DIR}{NC}\n")
    print("To use these packages, configure your worker:")
    print(f"{YELLOW}loadPyodide({{ indexURL: '/pyodide/', lockFileURL: '/pyodide/pyodide-lock.json' }}){NC}")
    
    sys.exit(0 if success else 1)

if __name__ == '__main__':
    main()
