<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { logger } from '$lib/utils/logger';
  import type {} from '$lib/types/pyscript';
  
  // Reactive state variables
  let isRunning = $state(false);
  let stopFlag = $state(true);
  let pythonOutput = $state<string[]>([]);
  let statusInfo = $state<any>({ stop_flag: true, init_done: false });
  
  // Handle messages from PyScript
  const handleMessage = (event: MessageEvent) => {
    const { type, content, level, stop_flag, timestamp, source } = event.data;
    
    switch (type) {
      case 'pyscript-output':
        // Forward to console
        console.log('[PyScript Output]', content);
        
        // Forward to Svelte logger
        if (level === 'error') {
          logger.error(`[PyScript] ${content}`);
        } else {
          logger.info(`[PyScript] ${content}`);
        }
        
        // Store in component state for display
        pythonOutput = [...pythonOutput, content];
        break;
        
      case 'pyscript-started':
        console.log('[PyScript] Script started', { timestamp, source });
        logger.info('[PyScript] Script execution started');
        isRunning = true;
        stopFlag = false;
        break;
        
      case 'pyscript-stopped':
        console.log('[PyScript] Script stopped', { timestamp, source });
        logger.info('[PyScript] Script execution stopped');
        isRunning = false;
        stopFlag = true;
        break;
        
      case 'pyscript-completed':
        console.log('[PyScript] Script completed', { timestamp, source });
        logger.info('[PyScript] Script execution completed');
        isRunning = false;
        stopFlag = true;
        break;
        
      case 'pyscript-status':
        console.log('[PyScript] Status update', { stop_flag, timestamp });
        statusInfo = { ...statusInfo, stop_flag };
        stopFlag = stop_flag;
        break;
        
      case 'pyscript-error':
        console.error('[PyScript] Error', event.data);
        logger.error(`[PyScript] ${event.data.error}`);
        break;
    }
  };
  
  // Button handlers for programmatic control
  const handleStart = () => {
    console.log('[Svelte] Starting PyScript via programmatic control');
    if (window.pyscriptStart) {
      const result = window.pyscriptStart();
      if (result) {
        logger.info('[Svelte] PyScript start command sent');
      } else {
        logger.error('[Svelte] Failed to start PyScript');
      }
    } else {
      logger.error('[Svelte] pyscriptStart function not available');
    }
  };
  
  const handleStop = () => {
    console.log('[Svelte] Stopping PyScript via programmatic control');
    if (window.pyscriptStop) {
      window.pyscriptStop();
      logger.info('[Svelte] PyScript stop command sent');
    } else {
      logger.error('[Svelte] pyscriptStop function not available');
    }
  };
  
  const handleToggleFlag = () => {
    console.log('[Svelte] Toggling stop_flag');
    if (window.setPyScriptFlag) {
      const newValue = !stopFlag;
      window.setPyScriptFlag('stop_flag', newValue);
      logger.info(`[Svelte] stop_flag set to ${newValue}`);
    } else {
      logger.error('[Svelte] setPyScriptFlag function not available');
    }
  };
  
  const handleGetStatus = () => {
    console.log('[Svelte] Getting PyScript status');
    if (window.getPyScriptStatus) {
      const status = window.getPyScriptStatus();
      console.log('[Svelte] Status:', status);
      logger.info(`[Svelte] Status: stop_flag=${status.stop_flag}`);
      statusInfo = status;
    } else {
      logger.error('[Svelte] getPyScriptStatus function not available');
    }
  };
  
  const clearOutput = () => {
    pythonOutput = [];
    logger.info('[Svelte] Output cleared');
  };
  
  // Setup and cleanup
  onMount(() => {
    console.log('[Svelte] PyScript test page mounted');
    logger.info('[Svelte] PyScript test page initialized');
    
    // Add message listener
    window.addEventListener('message', handleMessage);
    
    // Poll status periodically
    const statusInterval = setInterval(() => {
      if (window.getPyScriptStatus) {
        const status = window.getPyScriptStatus();
        statusInfo = status;
        stopFlag = status.stop_flag;
        isRunning = !status.stop_flag;
      }
    }, 1000);
    
    // Cleanup on destroy
    return () => {
      clearInterval(statusInterval);
    };
  });
  
  onDestroy(() => {
    console.log('[Svelte] PyScript test page unmounting');
    window.removeEventListener('message', handleMessage);
  });
</script>

<svelte:head>
  <title>Python Scripting Window - No iFrame</title>
  <!-- Plugin MUST load before PyScript -->
  <script type="module" src="/pyscript_tests/pyscript-plugin.js"></script>
  <link rel="stylesheet" href="https://pyscript.net/releases/2025.11.2/core.css">
  <!-- This script tag bootstraps PyScript -->
  <script type="module" src="https://pyscript.net/releases/2025.11.2/core.js"></script>
  <!-- Add our custom styles -->
  <link rel="stylesheet" href="/pyscript_tests/styles.css">
</svelte:head>

<div class="pyscript-container">
  <!-- Control Panel -->
  <div class="control-panel">
    <h3>PyScript Control Panel</h3>
    
    <div class="button-group">
      <button 
        class="btn btn-primary" 
        onclick={handleStart} 
        disabled={isRunning}
      >
        ▶ Start
      </button>
      
      <button 
        class="btn btn-danger" 
        onclick={handleStop} 
        disabled={!isRunning}
      >
        ⏹ Stop
      </button>
      
      <button 
        class="btn btn-secondary" 
        onclick={handleToggleFlag}
      >
        🚩 Toggle Flag
      </button>
      
      <button 
        class="btn btn-info" 
        onclick={handleGetStatus}
      >
        ℹ Get Status
      </button>
      
      <button 
        class="btn btn-warning" 
        onclick={clearOutput}
      >
        🗑 Clear Output
      </button>
    </div>
    
    <div class="status-display">
      <div class="status-item">
        <span class="label">Running:</span>
        <span class={isRunning ? 'badge badge-success' : 'badge badge-secondary'}>
          {isRunning ? 'YES' : 'NO'}
        </span>
      </div>
      
      <div class="status-item">
        <span class="label">Stop Flag:</span>
        <span class={stopFlag ? 'badge badge-danger' : 'badge badge-success'}>
          {stopFlag ? 'TRUE' : 'FALSE'}
        </span>
      </div>
    </div>
  </div>

  <!-- PyScript Output Display -->
  <div class="output-panel">
    <h4>Python Output Log ({pythonOutput.length} messages)</h4>
    <div class="output-content">
      {#each pythonOutput as line, i}
        <div class="output-line">{line}</div>
      {/each}
      {#if pythonOutput.length === 0}
        <div class="output-empty">No output yet...</div>
      {/if}
    </div>
  </div>

  <!-- Main Python Script -->
  <!-- PyScript script tags with custom attributes - TypeScript doesn't recognize them -->
  <script type="mpy" src="/pyscript_tests/script_events.py" env="arc_env" id="control-script"></script>
  <script type="mpy-editor" config="/pyscript_tests/pyscript.toml" env="arc_env" src="/pyscript_tests/init.py" setup id="init-script"></script>

  <div id="editor" style="display: block; min-height: 400px;"></div>
  <script type="mpy-editor" env="arc_env" target="editor" id="client-script" name="editor-worker" >
    import random
    import time
    
    from init import custom_print, check_running, signal_script_completion
    
    custom_print("client-script loaded")
    custom_print("Testing random: " + str(random.randint(1, 10)))
    
    # Test loop that respects stop_flag
    counter = 0
    while check_running() and counter < 5:
        custom_print(f"Loop iteration {counter}")
        counter += 1
        time.sleep(1)
    
    custom_print("Script completed")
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
  
  .control-panel {
    background: #f8f9fa;
    border: 1px solid #dee2e6;
    border-radius: 8px;
    padding: 1rem;
  }
  
  .control-panel h3 {
    margin: 0 0 1rem 0;
    font-size: 1.25rem;
    font-weight: 600;
  }
  
  .button-group {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
    margin-bottom: 1rem;
  }
  
  .btn {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    transition: all 0.2s;
  }
  
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .btn-primary {
    background: #007bff;
    color: white;
  }
  
  .btn-primary:hover:not(:disabled) {
    background: #0056b3;
  }
  
  .btn-danger {
    background: #dc3545;
    color: white;
  }
  
  .btn-danger:hover:not(:disabled) {
    background: #c82333;
  }
  
  .btn-secondary {
    background: #6c757d;
    color: white;
  }
  
  .btn-secondary:hover:not(:disabled) {
    background: #545b62;
  }
  
  .btn-info {
    background: #17a2b8;
    color: white;
  }
  
  .btn-info:hover:not(:disabled) {
    background: #117a8b;
  }
  
  .btn-warning {
    background: #ffc107;
    color: #212529;
  }
  
  .btn-warning:hover:not(:disabled) {
    background: #e0a800;
  }
  
  .status-display {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
  }
  
  .status-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  
  .label {
    font-weight: 500;
    color: #495057;
  }
  
  .badge {
    padding: 0.25rem 0.75rem;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
  }
  
  .badge-success {
    background: #28a745;
    color: white;
  }
  
  .badge-danger {
    background: #dc3545;
    color: white;
  }
  
  .badge-secondary {
    background: #6c757d;
    color: white;
  }
  
  .output-panel {
    background: #ffffff;
    border: 1px solid #dee2e6;
    border-radius: 8px;
    padding: 1rem;
  }
  
  .output-panel h4 {
    margin: 0 0 0.75rem 0;
    font-size: 1rem;
    font-weight: 600;
    color: #495057;
  }
  
  .output-content {
    background: #f8f9fa;
    border: 1px solid #dee2e6;
    border-radius: 4px;
    padding: 0.75rem;
    max-height: 300px;
    overflow-y: auto;
    font-family: 'Courier New', monospace;
    font-size: 0.875rem;
  }
  
  .output-line {
    padding: 0.25rem 0;
    border-bottom: 1px solid #e9ecef;
  }
  
  .output-line:last-child {
    border-bottom: none;
  }
  
  .output-empty {
    color: #6c757d;
    font-style: italic;
    text-align: center;
    padding: 2rem 0;
  }
  
  #editor {
    display: block;
    min-height: 400px;
  }
</style>
