<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Send } from "@lucide/svelte";
  
  // Command input state using Svelte 5 runes
  let commandInput = $state("");
  let commandHistory = $state<string[]>([]);
  let isProcessing = $state(false);
  
  // Command execution placeholder
  async function executeCommand(command: string) {
    isProcessing = true;
    
    try {
      // This is a placeholder for future implementation
      // In the future, this will connect to a command execution service
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate processing
      
      // Add a response placeholder
      commandHistory = [...commandHistory, 
        `> ${command}`,
        "Command execution not yet implemented."
      ];
    } catch (error) {
      commandHistory = [...commandHistory, 
        `> ${command}`,
        `Error: ${error instanceof Error ? error.message : String(error)}`
      ];
    } finally {
      isProcessing = false;
    }
  }
  
  // Handle command submission
  function handleSubmit() {
    if (!commandInput.trim() || isProcessing) return;
    
    const command = commandInput.trim();
    
    // Clear input immediately for better UX
    commandInput = "";
    
    // Execute the command
    executeCommand(command);
  }
</script>

<div class="flex flex-col h-full overflow-hidden">
  <div class="flex items-center justify-between px-2 py-1 border-b">
    <div class="flex items-center">
      <span class="text-sm font-medium">Interactive Console</span>
    </div>
    <div class="text-xs text-muted-foreground">
      Future Implementation
    </div>
  </div>
  
  <div class="flex-1 overflow-auto p-2 font-mono text-sm bg-muted/20">
    <div class="text-muted-foreground italic mb-4">
      Interactive console will be implemented in a future phase.
      <br>
      This is a placeholder UI for demonstration purposes.
    </div>
    
    {#each commandHistory as line, i}
      <div class="mb-1" class:text-blue-500={line.startsWith('>')} class:text-red-500={line.startsWith('Error:')}>
        {line}
      </div>
    {/each}
  </div>
  
  <div class="border-t p-2">
    <form on:submit|preventDefault={handleSubmit} class="flex gap-2">
      <Input 
        type="text" 
        placeholder="Enter command... (placeholder only)" 
        bind:value={commandInput}
        disabled={isProcessing}
        class="flex-1"
      />
      <Button type="submit" size="sm" disabled={isProcessing || !commandInput.trim()}>
        <Send class="size-4 mr-1" />
        Send
      </Button>
    </form>
  </div>
</div>
