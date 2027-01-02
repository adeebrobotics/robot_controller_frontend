<script lang="ts">
    import { Badge } from "$lib/components/ui/badge";
    import { Separator } from "$lib/components/ui/separator";
    import { systemStore, apiStore, connection } from '$lib/stores/system/index.svelte';
    import { config } from '$lib/stores/controller/config.svelte';
    import { ui } from '$lib/stores/system/ui.svelte';
    import { page } from '$app/state';
    
    const isInfoPage = $derived(page.url.pathname === '/info_page');
    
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
    
    // Keep response-time measurements independent from optional API activity logging.
    let responseTime = $derived.by(() => {
        const recentTimes = apiStore.responseTimes;
        if (recentTimes.length === 0) return '-';
        
        const avgDuration = recentTimes.reduce((sum, duration) => sum + duration, 0) / recentTimes.length;
        return `${Math.round(avgDuration)}ms`;
    });
</script>

<div class="bg-muted/40 border-t flex items-center justify-between h-8 px-4 text-sm text-muted-foreground right-0 z-10" class:fixed={!isInfoPage} class:relative={isInfoPage} class:bottom-16={ui.compactMode() && !isInfoPage} class:bottom-0={!ui.compactMode() && !isInfoPage} class:left-14={!ui.compactMode() && !isInfoPage} class:left-0={ui.compactMode() && !isInfoPage} class:w-full={isInfoPage}>
    <div class="flex items-center gap-3">
        <!-- UI Version Information -->
        <div class="flex items-center gap-1" class:hidden={ui.compactMode()}>
            <span class="font-medium">Software Version:</span>
            <span>{connection.softwareVersion()}</span>
            {#if systemStore.isDevelopment}
                <Badge variant="secondary" class="h-4 px-1 py-0 text-[10px] font-normal bg-orange-500/10 text-orange-600 border-orange-600/20">
                    {systemStore.state.environment.mode}
                </Badge>
            {/if}
        </div>
        
        <Separator orientation="vertical" class={ui.compactMode() ? 'hidden' : ''} />
        
        <div class="flex items-center gap-1" class:hidden={ui.compactMode()}>
            <span class="font-medium">Model:</span>
            <span>{modelStatus}</span>
        </div>
        
        <Separator orientation="vertical" class={ui.compactMode() ? 'hidden' : ''} />
        
        <div class="flex items-center gap-1">
            <span class="font-medium">Status:</span>
            <Badge variant="outline" class={`h-4 px-1 py-0 text-[10px] font-normal ${statusBadgeClass}`}>
                {connectionStatus}
            </Badge>
        </div>

        {#if apiStore.isWaiting}
            <Separator orientation="vertical" class={ui.compactMode() ? 'hidden' : ''} />
            
            <div class="flex items-center gap-1" class:hidden={ui.compactMode()}>
                <div class="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span class="text-blue-600">API</span>
            </div>
        {/if}
    </div>
    
    <div class="flex items-center gap-3" class:hidden={ui.compactMode()}>
        <div class="flex items-center gap-1">
            <span class="font-medium">Response:</span>
            <span>{responseTime}</span>
        </div>
    </div>
</div>
