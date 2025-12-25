<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { browser } from '$app/environment';
	import { pyodideWorkerService } from '$lib/services/pyodideWorker.service';

	// Dynamic imports for client-side only components
	let CodeMirror: any;
	let python: any;
	let editorLoaded = false;

	onMount(async () => {
		// Load CodeMirror only on client side
		const [cmModule, pythonModule] = await Promise.all([
			import('svelte-codemirror-editor'),
			import('@codemirror/lang-python')
		]);
		CodeMirror = cmModule.default;
		python = pythonModule.python;
		editorLoaded = true;

		// Set up output callback to capture print statements
		pyodideWorkerService.setOutputCallback((type, content) => {
			output += content;
		});
	});

	let code = `import sys
print("Hello from Pyodide!")
print(f"Python version: {sys.version}")

# Try some math
import math
result = math.sqrt(144)
print(f"Square root of 144 is {result}")

# Import a custom Python file from static/pyscript/
# Uncomment to test:
# import arc
# print(arc)

result`;

	let output = '';
	let isRunning = false;
	let isInitializing = false;

	async function handleRun() {
		if (isRunning) return;

		isRunning = true;
		isInitializing = true;
		output = 'Initializing Pyodide...\n';

		try {
			const startTime = performance.now();
			
			// Optional: Load Python files from static folder
			const files: Array<{ url: string; path: string }> = [
				{ url: '/pyscript/arc.py', path: 'arc.py' }
			];
			
			const { result, error } = await pyodideWorkerService.asyncRun(code, {}, files);
			const duration = ((performance.now() - startTime) / 1000).toFixed(2);

			isInitializing = false;

			if (error) {
				output += `\nError: ${error}\n`;
			} else if (result !== undefined) {
				output += `\n=> ${result}\n`;
			}
			output += `\nExecution time: ${duration}s\n`;
		} catch (err) {
			isInitializing = false;
			output += `\nUnexpected error: ${err}\n`;
		} finally {
			isRunning = false;
		}
	}

	function handleStop() {
		pyodideWorkerService.terminate();
		isRunning = false;
		isInitializing = false;
		output += '\n[Worker terminated]\n';
	}

	function handleClear() {
		output = '';
	}

	onDestroy(() => {
		// Clean up the worker when the component is destroyed
		pyodideWorkerService.terminate();
	});
</script>

<div class="container">
	<h1>Pyodide + CodeMirror Test</h1>
	<p>Test page for running Python code in a Web Worker using Pyodide and CodeMirror editor.</p>

	<div class="editor-section">
		<div class="editor-header">
			<h2>Python Code Editor</h2>
			<div class="button-group">
				<button on:click={handleRun} disabled={isRunning} class="btn btn-primary">
					{#if isInitializing}
						⏳ Initializing...
					{:else if isRunning}
						⏳ Running...
					{:else}
						▶️ Run
					{/if}
				</button>
				<button on:click={handleStop} disabled={!isRunning} class="btn btn-danger">
					⏹️ Stop
				</button>
				<button on:click={handleClear} class="btn btn-secondary">🗑️ Clear Output</button>
			</div>
		</div>

		<div class="editor-wrapper">
			{#if browser && editorLoaded}
				<svelte:component this={CodeMirror} bind:value={code} lang={python()} />
			{:else}
				<div class="editor-loading">Loading editor...</div>
			{/if}
		</div>
	</div>

	<div class="output-section">
		<h2>Output</h2>
		<pre class="output">{output || '(No output yet. Click Run to execute the Python code.)'}</pre>
	</div>

	<div class="info-section">
		<h3>ℹ️ Info</h3>
		<ul>
			<li>This page uses <strong>Pyodide</strong> to run Python code in a Web Worker</li>
			<li><strong>CodeMirror</strong> provides the editor with Python syntax highlighting</li>
			<li>The worker is initialized on first run (may take a few seconds)</li>
			<li>Click <strong>Stop</strong> to terminate the worker and cancel long-running code</li>
			<li>
				Try importing standard library modules like <code>math</code>, <code>statistics</code>,
				<code>json</code>, etc.
			</li>
		</ul>
	</div>
</div>

<style>
	.container {
		max-width: 1200px;
		margin: 0 auto;
		padding: 2rem;
		font-family: system-ui, -apple-system, sans-serif;
	}

	h1 {
		color: #2563eb;
		margin-bottom: 0.5rem;
	}

	h2 {
		font-size: 1.25rem;
		margin: 0;
		color: #374151;
	}

	h3 {
		font-size: 1.1rem;
		margin-top: 0;
		color: #4b5563;
	}

	.editor-section {
		margin-top: 2rem;
		border: 1px solid #e5e7eb;
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.editor-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 1rem;
		background-color: #f9fafb;
		border-bottom: 1px solid #e5e7eb;
	}

	.button-group {
		display: flex;
		gap: 0.5rem;
	}

	.btn {
		padding: 0.5rem 1rem;
		border: none;
		border-radius: 0.375rem;
		font-weight: 500;
		cursor: pointer;
		transition: all 0.2s;
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn-primary {
		background-color: #2563eb;
		color: white;
	}

	.btn-primary:hover:not(:disabled) {
		background-color: #1d4ed8;
	}

	.btn-danger {
		background-color: #dc2626;
		color: white;
	}

	.btn-danger:hover:not(:disabled) {
		background-color: #b91c1c;
	}

	.btn-secondary {
		background-color: #6b7280;
		color: white;
	}

	.btn-secondary:hover:not(:disabled) {
		background-color: #4b5563;
	}

	.editor-wrapper {
		min-height: 300px;
		position: relative;
	}

	.editor-loading {
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 300px;
		color: #6b7280;
		font-style: italic;
	}

	.editor-wrapper :global(.cm-editor) {
		height: 100%;
		min-height: 300px;
		font-size: 14px;
	}

	.output-section {
		margin-top: 2rem;
	}

	.output {
		background-color: #1f2937;
		color: #f3f4f6;
		padding: 1rem;
		border-radius: 0.5rem;
		min-height: 150px;
		max-height: 400px;
		overflow-y: auto;
		font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
		font-size: 14px;
		line-height: 1.5;
		white-space: pre-wrap;
		word-wrap: break-word;
	}

	.info-section {
		margin-top: 2rem;
		padding: 1.5rem;
		background-color: #eff6ff;
		border-radius: 0.5rem;
		border-left: 4px solid #2563eb;
	}

	.info-section ul {
		margin: 0.5rem 0 0 0;
		padding-left: 1.5rem;
	}

	.info-section li {
		margin-bottom: 0.5rem;
		color: #1f2937;
	}

	.info-section code {
		background-color: #dbeafe;
		padding: 0.125rem 0.375rem;
		border-radius: 0.25rem;
		font-family: 'Consolas', 'Monaco', monospace;
		font-size: 0.875em;
	}
</style>
