<script lang="ts">
    import { Badge } from "$lib/components/ui/badge";
    import { Separator } from "$lib/components/ui/separator";
    import { systemStore, apiStore, connection } from '$lib/stores/system/index.svelte';
    import { config } from '$lib/stores/controller/config.svelte';
    
    // Status information
    let modelStatus = $derived(config.getRobotModelName() ?? 'No Model');
    
    // Derive connection status from connection store
    let connectionStatus = $derived.by(() => {
        if (connection.connectionError()) return 'error';
        if (!connection.isConnected()) return 'disconnected';
        return 'connected';
    });
    
    // Derive badge variant and color based on status
    let statusBadgeClass = $derived.by(() => {
        if (connectionStatus === 'connected') {
            return 'bg-green-500/10 text-green-600 border-green-600/20';
        } else if (connectionStatus === 'error') {
            return 'bg-red-500/10 text-red-600 border-red-600/20';
        } else {
            return 'bg-gray-500/10 text-gray-600 border-gray-600/20';
        }
    });
    
    // Calculate average response time from recent API calls
    let responseTime = $derived.by(() => {
        const recentEntries = apiStore.log.slice(-10).filter(e => e.duration !== undefined);
        if (recentEntries.length === 0) return '-';
        
        const avgDuration = recentEntries.reduce((sum, e) => sum + (e.duration || 0), 0) / recentEntries.length;
        return `${Math.round(avgDuration)}ms`;
    });
</script>

<div class="bg-muted/40 border-t flex items-center justify-between h-8 px-4 text-sm text-muted-foreground fixed bottom-0 left-14 right-0 z-10">
    <div class="flex items-center gap-3">
        <!-- UI Version Information -->
        <div class="flex items-center gap-1">
            <span class="font-medium">Software Version:</span>
            <span>{connection.softwareVersion()}</span>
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
            <Badge variant="outline" class={`h-4 px-1 py-0 text-[10px] font-normal ${statusBadgeClass}`}>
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
            <span class="font-medium">Response:</span>
            <span>{responseTime}</span>
        </div>
    </div>
</div>
