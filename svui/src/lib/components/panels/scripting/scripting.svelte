<script lang="ts">
    import PyodideEditorPanel from '$lib/components/panels/pyodide/pyodide-editor-panel.svelte';

    const defaultCode = `import sys
print("Hello from ARC Python Editor!")
print(f"Python version: {sys.version}")

# Try some math
import math
result = math.sqrt(144)
print(f"Square root of 144 is {result}")

# Import arc module from static/pyscript/
# Uncomment to test:
# import arc
# print(arc)

result`;

    // Python files to load into Pyodide
    const pythonFiles = [
      { url: '/pymodules/SERVER.py', path: 'SERVER.py' },
      { url: '/pymodules/arc.py', path: 'arc.py' },
    ];
</script>

<svelte:head>
  <title>ARC Script Editor</title>
</svelte:head>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4 w-full">
        <h3 class="text-lg font-medium">ARC Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute Python scripts using Pyodide</p>
    </div>
    <!-- Use the Pyodide Editor Panel Component -->
    <div class="flex-1 min-h-0 w-full">
      <PyodideEditorPanel 
        initialCode={defaultCode}
        files={pythonFiles}
      />
    </div>

</div>

<style>
  /* Ensure proper layout */
  div :global(.card) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  
  div :global(.card-content) {
    flex: 1;
    min-height: 0;
  }
</style>
