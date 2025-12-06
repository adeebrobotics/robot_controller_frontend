<script lang="ts">
  import PyScriptEditor from '$lib/components/panels/pyscript/pyscript-editor.svelte';
  import '$lib/utils/pyscript/pyscript-plugin.ts';
</script>

<svelte:head>
  <title>Python Scripting Window</title>
  <link rel="stylesheet" href="https://pyscript.net/releases/2025.11.2/core.css">
  <!-- This script tag bootstraps PyScript -->
  <script type="module" src="https://pyscript.net/releases/2025.11.2/core.js"></script>
</svelte:head>

<div class="pyscript-container">
  <!-- PyScript initialization scripts -->
  
  <!-- Bridge script: Provides window.pyscript API (main thread) -->
  <script type="mpy" src="/pyscript/bridge.py" env="arc_env" id="bridge-script"></script>
  
  <!-- Init script: Setup environment (worker setup) -->
  <script type="mpy-editor" config="/pyscript/pyscript.toml" env="arc_env" src="/pyscript/init.py" setup id="init-script"></script>
  
  <!-- Use the PyScript Editor Component -->
  <PyScriptEditor 
    scriptSrc="/pyscript/init.py"
    configPath="/pyscript/pyscript.toml"
    editorId="editor"
    scriptId="client-script"
    envName="arc_env"
  />

  <!-- The actual mpy-editor script tag for testing -->
  <script type="mpy-editor" env="arc_env" target="editor" id="client-script" name="editor-worker" worker>
    import random
    import time
    
    from init import check_running
    
    print("client-script loaded")
    print("Testing random: " + str(random.randint(1, 10)))
    
    # Test loop that respects stop_flag
    counter = 0
    while check_running() and counter < 10:
        print(f"Loop iteration {counter}")
        counter += 1
        time.sleep(0.5)
    
    print("Script completed")
    
    # Signal completion via bridge
    from pyscript import window
    if hasattr(window, 'signal_script_completion'):
        window.signal_script_completion()
  </script>
  
</div>

<style>
  .pyscript-container {
    margin: 1rem;
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
</style>

