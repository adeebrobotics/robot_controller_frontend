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

self.onmessage = async (event) => {
  // Wait for Pyodide to be ready
  const pyodide = await pyodideReadyPromise;
  const { id, python, context, files, persistent } = event.data;
  
  try {
    // Load files into the virtual file system if provided
    if (files && Array.isArray(files)) {
      for (const file of files) {
        try {
          const response = await fetch(file.url);
          if (!response.ok) {
            throw new Error(`Failed to fetch ${file.url}: ${response.statusText}`);
          }
          const content = await response.text();
          
          // Write to Pyodide's virtual filesystem
          pyodide.FS.writeFile(file.path, content);
          console.log(`Loaded file into FS: ${file.path}`);
          self.postMessage({ type: 'stdout', content: `Loaded file: ${file.path}\n` });
        } catch (err) {
          self.postMessage({ type: 'stderr', content: `Error loading ${file.url}: ${err.message}\n` });
        }
      }
    }

    console.log('Executing Python code:', python);
    await pyodide.loadPackage("micropip");
    const micropip = pyodide.pyimport("micropip");
    await micropip.install('requests');
    
    // Load any packages the Python code needs (auto-detects imports)
    await pyodide.loadPackagesFromImports(python);
    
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
