// Web Worker for running Python code via Pyodide
// Uses local Pyodide files from /static/pyodide/ (no CDN)

import { loadPyodide } from '/pyodide/pyodide.mjs';

const baseURL = self.location.origin;
// Initialize Pyodide once when the worker starts
let pyodideReadyPromise = loadPyodide({
  indexURL: `${baseURL}/pyodide/`,
  stdout: (msg) => {
    // Capture stdout and send to main thread
    // Ensure newlines are preserved
    self.postMessage({ type: 'stdout', content: msg + '\n' });
  },
  stderr: (msg) => {
    // Capture stderr and send to main thread
    // Ensure newlines are preserved
    self.postMessage({ type: 'stderr', content: msg + '\n' });
  }
});

const loadedFiles = new Set();
const loadedImportSets = new Set();
let basePackagesPromise;

async function ensureBasePackages(pyodide) {
  if (!basePackagesPromise) {
    basePackagesPromise = (async () => {
      await pyodide.loadPackage('micropip');
      const micropip = pyodide.pyimport('micropip');
      await micropip.install('requests');
    })();
  }
  await basePackagesPromise;
}

let executionQueue = Promise.resolve();

self.onmessage = (event) => {
  const message = event.data;
  executionQueue = executionQueue.then(() => handleMessage(message)).catch((error) => {
    self.postMessage({ id: message.id, error: error instanceof Error ? error.message : String(error) });
  });
};

async function handleMessage(message) {
  const { id, python, context, files, persistent } = message;
  
  try {
    // Keep initialization errors associated with this request so the UI can
    // leave its loading state instead of waiting for a response forever.
    const pyodide = await pyodideReadyPromise;
    // Load files into the virtual file system if provided
    if (files && Array.isArray(files)) {
      for (const file of files) {
        const filePath = file.path.startsWith('/') ? file.path : `/${file.path}`;
        if (loadedFiles.has(filePath)) continue;
        try {
          let content = file.content;
          if (content === undefined && file.url) {
            const response = await fetch(file.url);
            if (!response.ok) {
              throw new Error(`Failed to fetch ${file.url}: ${response.statusText}`);
            }
            content = await response.text();
          }
          if (content === undefined) throw new Error(`No source provided for ${filePath}`);
          
          // Write to Pyodide's virtual filesystem
          pyodide.FS.writeFile(filePath, content);
          pyodide.FS.stat(filePath);
          loadedFiles.add(filePath);
          self.postMessage({ type: 'stdout', content: `Loaded shared Python module: ${filePath}\n` });
        } catch (err) {
          throw new Error(`Unable to load Python module ${filePath}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    }

    // Pyodide's current working directory can differ from the virtual FS root.
    // Include the root explicitly so absolute module files such as /arc.py import reliably.
    pyodide.runPython(`import sys\nif '/' not in sys.path:\n    sys.path.insert(0, '/')`);

    console.log('Executing Python code:', python);
    await ensureBasePackages(pyodide);

    // Load newly encountered import sets once; repeated console commands reuse
    // the packages already available in this long-lived worker.
    const importStatements = python.split('\n')
      .map((line) => line.trim())
      .filter((line) => /^(from\s+\S+\s+import\s+|import\s+\S+)/.test(line));
    const importKey = importStatements.join('\n');
    if (importKey && !loadedImportSets.has(importKey)) {
      await pyodide.loadPackagesFromImports(python);
      loadedImportSets.add(importKey);
    }
    
    // Create a Python dictionary from the context object
    const dict = pyodide.globals.get('dict');
    const globals = persistent ? pyodide.globals : dict(Object.entries(context || {}));

    pyodide.globals.set("SERVER_URL", `${baseURL}`);
    
    // Execute the Python code with the given context
    const result = await pyodide.runPythonAsync(python, { globals });
    
    // Send the result back to the main thread
    self.postMessage({ id, result });
  } catch (error) {
    // Send any errors back to the main thread
    self.postMessage({ id, error: error.message });
  }
};
