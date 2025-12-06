<script lang="ts">
    import PyScriptEditor from '$lib/components/panels/pyscript/pyscript-editor.svelte';
    import { logger } from '$lib/utils/logger';
    import '$lib/utils/pyscript/pyscript-plugin.ts';
</script>

<svelte:head>
  <title>ARC Script Editor</title>
  <link rel="stylesheet" href="https://pyscript.net/releases/2025.11.2/core.css">
  <!-- This script tag bootstraps PyScript -->
  <script type="module" src="https://pyscript.net/releases/2025.11.2/core.js"></script>
</svelte:head>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4 w-full">
        <h3 class="text-lg font-medium">ARC Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute robot control scripts</p>
    </div>
    <!-- Use the PyScript Editor Component -->
    <div class="flex-1 min-h-0 w-full">
      <PyScriptEditor 
        scriptSrc="/pyscript/init.py"
        configPath="/pyscript/pyscript.toml"
        editorId="arc-editor"
        scriptId="arc-client-script"
        envName="arc_env"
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
