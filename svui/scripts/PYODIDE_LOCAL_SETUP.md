# Local Pyodide Setup - No CDN

This setup allows Pyodide to run completely offline using local package files.

## What Was Implemented

1. **Download Script** (`scripts/download-packages.py`)
   - Downloads wheel files from Pyodide CDN
   - Automatically resolves and downloads dependencies
   - Verifies SHA256 integrity of downloaded packages
   - Saves packages to `static/pyodide/full/`

2. **Copy Runtime Script** (`scripts/copy-pyodide.sh`)
   - Copies Pyodide core runtime from node_modules to static folder
   - Files copied: pyodide.mjs, pyodide.asm.wasm, python_stdlib.zip, pyodide-lock.json

3. **Updated Worker** (`static/pyodide-worker.mjs`)
   - Changed from `/node_modules/pyodide/` to `/pyodide/` paths
   - Uses local lockfile: `lockFileURL: '/pyodide/pyodide-lock.json'`
   - Packages load from `static/pyodide/full/*.whl` files

## Directory Structure

```
static/pyodide/
├── pyodide.mjs              # Core runtime loader
├── pyodide.asm.js           # WebAssembly JS glue
├── pyodide.asm.wasm         # WebAssembly binary
├── python_stdlib.zip        # Python standard library
├── pyodide-lock.json        # Package metadata
└── full/                    # Downloaded packages
    ├── requests-2.32.4-py3-none-any.whl
    ├── certifi-2025.8.3-py3-none-any.whl
    ├── charset_normalizer-3.4.3-py3-none-any.whl
    ├── idna-3.10-py3-none-any.whl
    └── urllib3-2.5.0-py3-none-any.whl
```

## How to Download Packages

Download `requests` and all its dependencies:

```bash
python3 scripts/download-packages.py requests
```

Download multiple packages at once:

```bash
python3 scripts/download-packages.py requests numpy pandas matplotlib
```

Available via npm scripts:

```bash
pnpm download:packages requests numpy
```

## How It Works

1. **Worker Configuration**
   ```javascript
   loadPyodide({
     indexURL: '/pyodide/',                    // Points to runtime files
     lockFileURL: '/pyodide/pyodide-lock.json' // Contains package metadata
   })
   ```

2. **Package Loading**
   - When Python code imports a package (e.g., `import requests`)
   - `loadPackagesFromImports()` checks the lockfile
   - Finds `file_name` for the package and dependencies
   - Loads `.whl` files from `/pyodide/full/` directory
   - Verifies SHA256 checksum before installation

3. **No CDN Required**
   - All files served from local static folder
   - Works completely offline
   - Faster loading (no network latency)
   - No CORS issues

## Testing

The test page is at: `/test_pyscript/pyodide_cm`

Test code:
```python
import requests

response = requests.get('https://api.github.com')
print(f"Status: {response.status_code}")
print(response.json())
```

## Build Integration

The download script is separate from the build process to avoid downloading large files repeatedly.

**Initial Setup** (one-time):
```bash
# Copy runtime files
pnpm copy:pyodide

# Download packages you need
python3 scripts/download-packages.py requests numpy pandas
```

**Build Process**:
```bash
pnpm build:assets  # Copies other assets
pnpm build         # Vite build (uses static/pyodide)
```

## Package Management

### Add New Packages

```bash
python3 scripts/download-packages.py scipy scikit-learn
```

The script:
- ✓ Checks if already downloaded (skips duplicates)
- ✓ Resolves and downloads dependencies recursively
- ✓ Verifies SHA256 for integrity
- ✓ Shows progress and summary

### Check Downloaded Packages

```bash
ls -lh static/pyodide/full/*.whl
```

### Remove Unused Packages

```bash
rm static/pyodide/full/package-name-*.whl
```

## File Sizes

- Core runtime: ~12 MB (pyodide.asm.wasm + stdlib)
- requests + deps: ~470 KB (5 wheels)
- Full Pyodide (all 300+ packages): ~200-300 MB

## Troubleshooting

### Package not found in lockfile
The package may not be available in Pyodide. Check available packages at:
https://pyodide.org/en/stable/usage/packages-in-pyodide.html

### SHA256 mismatch
The downloaded file is corrupted. Delete it and re-run the download script.

### Module not found at runtime
The package may not be downloaded. Run:
```bash
python3 scripts/download-packages.py <package-name>
```

### Worker fails to load
Check browser console for:
- 404 errors (file paths incorrect)
- CORS errors (dev server configuration)
- Network tab to see which files are loaded

## CDN Fallback

If you need CDN access as fallback, modify the worker:

```javascript
loadPyodide({
  indexURL: '/pyodide/',
  lockFileURL: '/pyodide/pyodide-lock.json',
  // Fallback to CDN if local file not found
  packageBaseUrl: '/pyodide/full/',  // Try local first
  // Or use default CDN as fallback by omitting packageBaseUrl
})
```
