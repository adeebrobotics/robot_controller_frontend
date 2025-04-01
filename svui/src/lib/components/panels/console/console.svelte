<script lang="ts">
    import { Button } from "$lib/components/ui/button/index.js";
    import { Badge } from "$lib/components/ui/badge/index.js";
    import CornerDownLeft from "lucide-svelte/icons/corner-down-left";
    import X from "lucide-svelte/icons/x";
    import { Textarea } from "$lib/components/ui/textarea/index.js";
    
    // Sample console messages
    let consoleMessages = [
        { type: 'info', message: 'System initialized' },
        { type: 'success', message: 'Connected to robot controller' },
        { type: 'error', message: 'Error: Failed to execute command' },
        { type: 'warning', message: 'Warning: Battery level low' }
    ];
    
    let command = '';
    
    function executeCommand() {
        if (command.trim()) {
            consoleMessages = [...consoleMessages, { type: 'command', message: `> ${command}` }];
            command = '';
        }
    }
    
    function clearConsole() {
        consoleMessages = [];
    }
</script>

<div class="bg-background border rounded-md flex flex-col overflow-hidden">
    <div class="flex items-center justify-between p-2 border-b">
        <div class="flex items-center gap-2">
            <Badge variant="outline">Console</Badge>
        </div>
        <Button variant="ghost" size="icon" on:click={clearConsole}>
            <X class="size-4" />
            <span class="sr-only">Clear Console</span>
        </Button>
    </div>
    
    <div class="flex-1 overflow-auto p-2 font-mono text-sm">
        {#each consoleMessages as message}
            <div class="mb-1" class:text-green-500={message.type === 'success'} class:text-red-500={message.type === 'error'} class:text-yellow-500={message.type === 'warning'} class:text-blue-500={message.type === 'info'} class:text-gray-400={message.type === 'command'}>
                {message.message}
            </div>
        {/each}
    </div>
    
    <div class="border-t p-2 flex items-center">
        <Textarea 
            bind:value={command}
            placeholder="Enter command..."
            class="min-h-8 resize-none border-0 p-2 shadow-none focus-visible:ring-0"
            on:keydown={(e) => e.key === 'Enter' && !e.shiftKey && (executeCommand(), e.preventDefault())}
        />
        <Button type="button" size="sm" class="ml-2" on:click={executeCommand}>
            <CornerDownLeft class="size-3.5 mr-1" />
            Run
        </Button>
    </div>
</div>
