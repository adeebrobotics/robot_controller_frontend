<script lang="ts">
    import { Button } from "$lib/components/ui/button/index.js";
    import { CornerDownLeft, X, Terminal } from '@lucide/svelte';
    import { Textarea } from "$lib/components/ui/textarea/index.js";
    import { console } from "$lib/stores/console.svelte";
    import type { ConsoleMessage } from "$lib/types/console.types";
    
    // Subscribe to console messages from the store
    // TODO: Implement this
    const consoleMessages = [{} as ConsoleMessage] //$derived(console.messages);
    
    // Flag to control command input visibility
    let showCommandInput = $state(false);
    
    let command = $state('');
    
    function executeCommand() {
        if (command.trim()) {
            // Add command to console with 'user' as the source
            console.log('command', `> ${command}`, 'user');
            
            // TODO: Actual command execution logic here
            
            command = '';
        }
    }
    
    function clearConsole() {
        console.clear();
    }
    
    function toggleCommandInput() {
        showCommandInput = !showCommandInput;
    }

    // Add some example messages with different sources
    function addExampleMessages() {
        console.log('info', 'API connection established', 'api');
        console.log('warning', 'Battery level is low', 'controller');
        console.log('error', 'Failed to execute script', 'pyscript');
        console.log('info', 'Robot position updated', '3dsim');
    }
</script>

<div class="bg-background border rounded-md flex flex-col overflow-hidden">
    <div class="flex items-center justify-between px-2 py-1 border-b">
        <div class="flex items-center">
            <span class="text-sm font-medium">System Messages</span>
        </div>
        <div class="flex items-center gap-1">
            <Button variant="ghost" size="icon" class="h-7 w-7" onclick={toggleCommandInput} title={showCommandInput ? "Hide command input" : "Show command input"}>
                <Terminal class="size-4" />
                <span class="sr-only">{showCommandInput ? "Hide command input" : "Show command input"}</span>
            </Button>
            <Button variant="ghost" size="icon" class="h-7 w-7" onclick={clearConsole} title="Clear console">
                <X class="size-4" />
                <span class="sr-only">Clear Console</span>
            </Button>
        </div>
    </div>
    
    <div class="flex-1 overflow-auto p-2 font-mono text-sm">
        {#each consoleMessages as message}
            <div class="mb-1" class:text-green-500={message.type === 'success'} class:text-red-500={message.type === 'error'} class:text-yellow-500={message.type === 'warning'} class:text-blue-500={message.type === 'info'} class:text-gray-400={message.type === 'command'}>
                {#if message.time}
                    <span class="text-xs text-muted-foreground mr-2">
                        {message.time.toLocaleTimeString()}
                    </span>
                {/if}
                {#if message.source}
                    <span class="text-xs bg-muted px-1 rounded mr-1">{message.source}</span>
                {/if}
                {message.message}
            </div>
        {/each}
    </div>
    
    {#if showCommandInput}
        <div class="border-t p-2 flex items-center">
            <Textarea 
                bind:value={command}
                placeholder="Enter command..."
                class="min-h-8 resize-none border-0 p-2 shadow-none focus-visible:ring-0"
                onkeydown={(e) => e.key === 'Enter' && !e.shiftKey && (executeCommand(), e.preventDefault())}
            />
            <Button type="button" size="sm" class="ml-2" onclick={executeCommand}>
                <CornerDownLeft class="size-3.5 mr-1" />
                Run
            </Button>
        </div>
    {/if}
</div>

<!-- Uncomment to add example messages for testing
<svelte:component this={null} use:addExampleMessages />
-->
