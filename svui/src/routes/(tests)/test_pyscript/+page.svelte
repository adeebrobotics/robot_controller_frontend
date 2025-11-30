<script lang="ts">
  import PyScriptEditor from '$lib/components/panels/pyscript/pyscript-editor.svelte';
</script>

<svelte:head>
  <title>Python Scripting Window</title>
  <!-- Plugin MUST load before PyScript -->
  <script type="module" src="/pyscript/pyscript-plugin.js"></script>
  <link rel="stylesheet" href="https://pyscript.net/releases/2025.11.2/core.css">
  <!-- This script tag bootstraps PyScript -->
  <script type="module" src="https://pyscript.net/releases/2025.11.2/core.js"></script>
  <!-- Add our custom styles -->
  <link rel="stylesheet" href="/pyscript/styles.css">
</svelte:head>

<div class="pyscript-container">
  <!-- Main Python Script -->
  <!-- PyScript script tags with custom attributes -->
  <script type="mpy" src="/pyscript/script_events.py" env="arc_env" id="control-script"></script>
  <script type="mpy-editor" config="/pyscript/pyscript.toml" env="arc_env" src="/pyscript/init.py" setup id="init-script"></script>

  <!-- Use the PyScript Editor Component -->
  <PyScriptEditor 
    scriptSrc="/pyscript/init.py"
    configPath="/pyscript/pyscript.toml"
    editorId="editor"
    scriptId="client-script"
    envName="arc_env"
  />

  <!-- The actual mpy-editor script tag needs to be here for PyScript to process it -->
  <script type="mpy-editor" env="arc_env" target="editor" id="client-script" name="editor-worker" >
    import random
    import time
    
    from init import check_running, signal_script_completion
    from init import custom_print as print
    
    print("client-script loaded")
    print("Testing random: " + str(random.randint(1, 10)))
    
    # Test loop that respects stop_flag
    counter = 0
    while check_running() and counter < 5:
        print(f"Loop iteration {counter}")
        counter += 1
        time.sleep(1)
    
    print("Script completed")
    # Signal that script has finished execution
    signal_script_completion()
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

