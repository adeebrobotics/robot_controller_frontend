<script lang="ts">
    import { Badge } from "$lib/components/ui/badge";
    import { Separator } from "$lib/components/ui/separator";
    import { systemStore, apiStore, connection } from '$lib/stores/system/index.svelte';
    
    // Status information
    let modelStatus = "ARC1000";
    let connectionStatus = $state("Not Initialized");
    let cpuUsage = "23%";
    let responseTime = "42ms";

    $effect(() => {
        if(connection.connectionError != null){ connectionStatus = 'Error'}
    })
</script>

<div class="bg-muted/40 border-t flex items-center justify-between h-8 px-4 text-sm text-muted-foreground fixed bottom-0 left-14 right-0 z-10">
    <div class="flex items-center gap-3">
        <!-- UI Version Information -->
        <div class="flex items-center gap-1">
            <span class="font-medium">UI:</span>
            <span>{systemStore.displayVersion}</span>
            {#if systemStore.isDevelopment}
                <Badge variant="secondary" class="h-4 px-1 py-0 text-[10px] font-normal bg-orange-500/10 text-orange-600 border-orange-600/20">
                    {systemStore.state.environment.mode}
                </Badge>
            {/if}
        </div>
        
        <Separator orientation="vertical" />
        
        <div class="flex items-center gap-1">
            <span class="font-medium">Model:</span>
            <span>{modelStatus}</span>
        </div>
        
        <Separator orientation="vertical" />
        
        <div class="flex items-center gap-1">
            <span class="font-medium">Status:</span>
            <!-- TODO: update the colors using classes for error/valid etc -->
            <Badge variant="outline" class="h-4 px-1 py-0 text-[10px] font-normal bg-green-500/10 text-green-600 border-green-600/20">
                {connectionStatus}
            </Badge>
        </div>

        {#if apiStore.isWaiting}
            <Separator orientation="vertical" />
            
            <div class="flex items-center gap-1">
                <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span class="text-blue-600">API</span>
            </div>
        {/if}
    </div>
    
    <div class="flex items-center gap-3">
        <div class="flex items-center gap-1">
            <span class="font-medium">CPU:</span>
            <span>{cpuUsage}</span>
        </div>
        
        <Separator orientation="vertical" />
        
        <div class="flex items-center gap-1">
            <span class="font-medium">Response:</span>
            <span>{responseTime}</span>
        </div>
    </div>
</div>
