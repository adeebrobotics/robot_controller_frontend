# Pyodide Integration Technical Reference

**Status:** ✅ IMPLEMENTED (December 17, 2025)

## Executive Summary

Pyodide provides CPython 3.11 execution in-browser via WebAssembly for robot control scripting without backend dependencies. Architecture uses three-tier design: **Svelte components** (UI) → **Service layer** (message coordination) → **Web Worker** (Pyodide runtime). Key characteristics:

- **Non-blocking**: Worker-based execution prevents UI freeze
- **Request/response protocol**: ID-based message correlation with Promise API
- **Virtual file system**: Python modules loaded into Emscripten FS
- **Cold start**: 2-5s initial load, then 50-200ms execution
- **Memory footprint**: 150-300MB per worker instance


## Architecture Overview

### System Layers

```mermaid
graph TB
    subgraph "Main Thread (UI)"
        A[Svelte Components]
        B[PyodideWorkerService]
        A -->|asyncRun| B
        B -->|callbacks| A
    end
    
    subgraph "Web Worker Thread"
        C[pyodide-worker.mjs]
        D[Pyodide Runtime WASM]
        C --> D
    end
    
    subgraph "Static File Server"
        E[/pyodide/]
        F[/pymodules/]
        E -->|fetch| D
        F -->|fetch| D
    end
    
    B <-->|postMessage| C
    
    style A fill:#a8d5ff
    style B fill:#ffd5a8
    style C fill:#d5ffa8
    style D fill:#ffa8d5
```

### Component Responsibilities

| Layer | Component | Role |
|-------|-----------|------|
| **UI** | `pyodide-editor-panel.svelte` | Orchestration: state, lifecycle, actions (Run/Stop/Clear) |
| | `pyodide-code-editor.svelte` | CodeMirror wrapper with Python syntax highlighting |
| | `pyodide-output-terminal.svelte` | Styled stdout/stderr display |
| **Service** | `PyodideWorkerService` | Singleton managing worker lifecycle, message ID generation, Promise correlation |
| **Worker** | `pyodide-worker.mjs` | Pyodide initialization, file system setup, code execution |
| **Runtime** | Pyodide WASM | CPython 3.11.3 interpreter, virtual FS, package loader |

## Initialization & Communication

### Worker Lifecycle

```mermaid
sequenceDiagram
    participant C as Component
    participant S as Service
    participant W as Worker
    participant P as Pyodide

    C->>S: asyncRun(code, ctx, files)
    S->>W: new Worker('/pyodide-worker.mjs')
    
    Note over W,P: One-time initialization
    W->>P: loadPyodide({indexURL: '/pyodide/'})
    P-->>W: Downloads 14MB .wasm + 6MB stdlib
    P-->>W: CPython initialized (2-5s)
    
    W->>S: Worker ready
    S->>W: {id: 1, python, context, files}
    
    Note over W,P: Per-execution
    W->>P: writeFile(arc.py)
    W->>P: loadPackage('micropip')
    W->>P: micropip.install('requests')
    W->>P: runPythonAsync(code)
    
    P-->>W: result / error
    W-->>S: {id: 1, result}
    S-->>C: Promise resolves
```

**Cold start (first execution):** 2-5 seconds
- Worker creation: ~10ms
- WASM download: 200-500ms (cached)
- WASM compilation: 1-2s
- Package installation: 500ms-1s

**Warm execution:** 50-200ms (worker stays alive)

### Message Protocol

**Request (Main → Worker):**
```typescript
interface WorkerMessage {
  id: number;              // Auto-incremented unique ID
  python: string;          // Code to execute
  context?: Record<string, any>;  // JS objects → Python globals
  files?: {url: string, path: string}[];  // Modules to load
}
```

**Response (Worker → Main):**
```typescript
interface WorkerResponse {
  id: number;              // Matches request
  result?: any;            // Python return value (JS-converted)
  error?: string;          // Exception message
}

interface OutputMessage {
  type: 'stdout' | 'stderr';
  content: string;
}
```

**Correlation mechanism:**
1. Service generates unique ID
2. Creates Promise with event listener filtering by ID
3. Posts message to worker
4. Worker responds with same ID
5. Listener resolves Promise and removes itself

## File System & Module Loading

### Virtual File System

Pyodide uses Emscripten's in-memory FS (not persistent across worker restarts):

```javascript
// Worker loads files on each execution
for (const {url, path} of files) {
  const content = await fetch(url).then(r => r.text());
  pyodide.FS.writeFile(path, content);  // Write to virtual /
}

// Python sees files as normal paths
// import arc  → reads from /arc.py
```

**Current Python modules** (`/pymodules/`):
- `arc.py` - Robot control API (EtherCAT, motion, CoE)
- `SERVER.py` - Config: `SERVER_URL='http://127.0.0.1:5173'`

**SERVER.py substitution:** Build script updates URL for production vs dev

### Stdout/Stderr Redirection

```javascript
// Configured at Pyodide initialization
loadPyodide({
  indexURL: '/pyodide/',
  stdout: (msg) => postMessage({type: 'stdout', content: msg + '\n'}),
  stderr: (msg) => postMessage({type: 'stderr', content: msg + '\n'})
});
```

Output streams to main thread via postMessage, aggregated in component state.

## Package Management

### Offline-First Strategy

**Why offline:** Reliability, speed, no CDN dependency at runtime

**Build-time setup:**
```bash
# 1. Copy runtime from node_modules
bash scripts/copy-pyodide.sh
  # → static/pyodide/{pyodide.mjs, pyodide.asm.wasm, python_stdlib.zip}

# 2. Download packages from jsdelivr CDN
python3 scripts/download-packages.py micropip requests packaging
  # → Downloads .whl + dependencies to static/pyodide/
  # → Verifies SHA256 from pyodide-lock.json
```

**Runtime loading (in worker):**
```javascript
await pyodide.loadPackage("micropip");  // Local .whl
const micropip = pyodide.pyimport("micropip");
await micropip.install('requests');     // Local .whl

await pyodide.loadPackagesFromImports(python);  // Auto-detect
```

**Pinned versions:**
- Pyodide: v0.29.0
- Python: 3.11.3 (embedded)
- micropip: 0.11.0
- requests: 2.32.4 + dependencies (certifi, urllib3, idna, charset-normalizer)

**Adding packages:**
```bash
python3 scripts/download-packages.py numpy pandas
# Downloads to static/pyodide/, automatically included
```

## Component Implementation (Svelte 5)

### Main Panel Component

**File:** `lib/components/panels/pyodide/pyodide-editor-panel.svelte`

**State management (runes pattern):**
```svelte
<script lang="ts">
  let code = $state(initialCode);
  let output = $state('');
  let isRunning = $state(false);
  
  let statusText = $derived(
    isInitializing ? 'Initializing...' : 
    isRunning ? 'Running' : 'Ready'
  );
  
  $effect(() => {
    pyodideWorkerService.setOutputCallback((type, content) => {
      output += content;
    });
    return () => pyodideWorkerService.terminate();
  });
</script>
```

**Key features:**
- Svelte 5 `$state`, `$derived`, `$effect` runes
- shadcn-svelte components (Card, Button, Badge)
- CSS variables for theming
- Initialization on mount (not on first Run)

### Code Editor Component

**File:** `lib/components/panels/pyodide/pyodide-code-editor.svelte`

```svelte
<script lang="ts">
  let { code = $bindable('') }: Props = $props();
  
  onMount(async () => {
    [CodeMirror, python] = await Promise.all([
      import('svelte-codemirror-editor'),
      import('@codemirror/lang-python')
    ]);
  });
</script>
```

**Features:** Lazy CodeMirror loading, `$bindable` two-way binding, theme CSS variables

### Output Terminal Component

**File:** `lib/components/panels/pyodide/pyodide-output-terminal.svelte`

Minimal component: ScrollArea + pre-formatted output with empty state handling.

## Build & Deployment

### Development Workflow

```bash
pnpm install                 # Installs pyodide@0.29.0
pnpm run build:assets        # One-time: copy runtime + download packages
pnpm run dev                 # Start dev server (http://127.0.0.1:5173)
```

### Production Build

```bash
pnpm run release
# → Executes scripts/build-and-release.sh:
#   1. Clean build/ and .svelte-kit/
#   2. Copy Pyodide runtime
#   3. Download packages
#   4. Update SERVER.py with production URL
#   5. vite build → build/
```

**Build output:**
```
build/
├── pyodide/              # 20MB+ runtime + packages
├── pymodules/            # arc.py, SERVER.py
├── pyodide-worker.mjs    # Worker script
└── _app/                 # Svelte app bundle
```

### Git Strategy

**Commit:**
- ✅ Source: `src/`, `scripts/`
- ✅ Python modules: `static/pymodules/*.py`
- ✅ Build scripts: `scripts/*.sh`, `scripts/*.py`

**Ignore (regenerated):**
- ❌ `static/pyodide/*` (from node_modules)
- ❌ `build/` (from vite build)

**Rationale:** 20MB+ runtime regenerated from `node_modules/pyodide/`

## Debugging & Troubleshooting

### Common Issues

| Symptom | Cause | Solution |
|---------|-------|----------|
| Worker 404 | Relative path | Use absolute: `new Worker('/pyodide-worker.mjs')` |
| 5+ second init | Cold WASM load | Expected first-run; preload in `$effect` on mount |
| `import arc` fails | File not loaded | Check Network tab for fetch failures; verify `files` prop |
| Infinite loop hangs | No Python interrupt | Call `pyodideWorkerService.terminate()` |
| Package not found | Missing .whl | Run `python3 scripts/download-packages.py <pkg>` |

### Debugging Techniques

**1. Worker initialization:**
```javascript
// In pyodide-worker.mjs
console.log('Worker started');
pyodideReadyPromise.then(() => console.log('Pyodide ready'));
```

**2. Message protocol:**
```typescript
// In PyodideWorkerService
console.log('→ Worker:', {id, python, files});
worker.onmessage = (e) => console.log('← Worker:', e.data);
```

**3. File system:**
```javascript
// In worker after writeFile
console.log('FS contents:', pyodide.FS.readdir('/'));
```

**4. Network requests:**
DevTools → Network → Filter: `.wasm`, `.whl`, `.py` → Check for 404s

### Performance Metrics

**Initialization:**
- Worker creation: ~10ms
- WASM download + compile: 1-2s (first time)
- Package install: 500ms-1s
- **Total cold start: 2-5s**

**Execution:**
- Code parsing: ~10ms
- Python runtime: varies
- **Typical: 50-200ms**

**Memory:**
- Worker baseline: ~50MB
- After Pyodide load: ~120MB
- With packages: ~150-200MB
- **Peak usage: 200-300MB**

## Optimization Opportunities

**Current inefficiencies:**
1. **Package reinstall:** Worker reinstalls `micropip`/`requests` on every execution (cached by Pyodide but redundant fetch)
2. **File reloading:** `arc.py` fetched and written to FS each execution
3. **No preloading:** Worker created on first Run, not on component mount

**Potential improvements:**
```javascript
// Move to one-time init block
let packagesLoaded = false;
if (!packagesLoaded) {
  await micropip.install('requests');
  packagesLoaded = true;
}

// Preload in component
$effect(() => {
  pyodideWorkerService.ensureWorker();  // Init immediately
});
```

## Security Considerations

**Worker sandbox:**
- No direct DOM access
- No localStorage/sessionStorage from worker
- Isolated execution context

**Network access:**
- Worker can `fetch()` any URL (same CORS rules)
- Python `requests` library works (via pyodide-http)
- Backend API calls from `arc.py` to `SERVER_URL`

**Limitations:**
- No file system persistence (virtual FS only)
- No access to native Python C extensions
- Memory limits (browser-imposed ~2GB typical)

## Future Enhancements

1. **Worker pool:** Multiple workers for parallel execution
2. **Persistent FS:** Use OPFS (Origin Private File System) for file persistence
3. **Package caching:** IndexedDB for package storage
4. **Precompiled modules:** Ship bytecode instead of source
5. **Streaming output:** Line-by-line output during long executions

## References

- [Pyodide Documentation](https://pyodide.org/en/stable/)
- [Emscripten File System API](https://emscripten.org/docs/api_reference/Filesystem-API.html)
- [Web Workers API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API)
- [Svelte 5 Runes](https://svelte.dev/docs/svelte/what-are-runes)
- Project structure: [/svui/README.md](../../README.md)
