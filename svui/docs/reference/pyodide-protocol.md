# Pyodide Worker Message Protocol

Python code execution in a Web Worker using Pyodide WASM runtime.

Source: `src/lib/services/pyodideWorker.service.ts`

## Architecture

```
Scripting Panel (UI)
  └─> PyodideWorkerService (main thread singleton)
        └─> Web Worker (/pyodide-worker.mjs)
              └─> Pyodide WASM runtime
```

The worker is lazily initialized on the first `asyncRun()` call.

## WorkerMessage (main → worker)

```ts
interface WorkerMessage {
  id: number;                        // auto-incrementing request ID
  python: string;                    // Python code to execute
  context?: Record<string, any>;     // JS objects exposed in Python scope
  files?: Array<{
    url: string;                     // fetch URL
    path: string;                    // mount path in Pyodide filesystem
  }>;
}
```

## WorkerResponse (worker → main)

```ts
interface WorkerResponse {
  id?: number;                       // matches the request ID
  type?: 'stdout' | 'stderr';
  content?: string;
  result?: any;                      // Python execution result
  error?: string;                    // traceback or error message
}
```

Stdout/stderr messages are streamed as they occur (no id). The final result/error message includes the matching `id`.

## Request/Response Flow

```
1. asyncRun(python, context?, files?)
   ├─ generate id = ++lastId
   ├─ register one-time listener for this id
   └─ postMessage({ id, python, context, files })

2. Worker executes Python
   ├─ stdout → postMessage({ type: 'stdout', content: '...' })
   └─ stderr → postMessage({ type: 'stderr', content: '...' })

3. Execution completes
   └─ postMessage({ id, result: ..., error: ... })
```

## Output Callback

```ts
type OutputCallback = (type: 'stdout' | 'stderr', content: string) => void;

pyodideWorkerService.setOutputCallback(callback);
```

The scripting panel wires this callback to the SysTray console.

## Cancellation

```ts
pyodideWorkerService.terminate();
```

Terminates the worker entirely. A new worker is created on the next `asyncRun()` call. This is the only cancellation mechanism — there is no graceful interrupt.

## Worker Lifecycle

```
NOT_CREATED → RUNNING → TERMINATED → NOT_CREATED (cycle repeats)
```

`isRunning()` returns true if the Worker instance exists.
