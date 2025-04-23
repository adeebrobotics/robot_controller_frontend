<!-- A small component to show server connection status -->
<script lang="ts">
    import { Badge } from "$lib/components/ui/badge";
    import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/ui/tooltip";

    export let connected: boolean;
    export let error: string | undefined = undefined;
</script>

<div class="flex items-center gap-2">
    <Tooltip>
        <TooltipTrigger>
            <Badge variant={connected ? "default" : "destructive"} class="cursor-help">
                {connected ? "Connected" : "Disconnected"}
            </Badge>
        </TooltipTrigger>
        <TooltipContent>
            {#if connected}
                Connected to server
            {:else}
                {error || "Not connected to server"}
            {/if}
        </TooltipContent>
    </Tooltip>
</div>

<style>
    /* Add any custom styles here */
</style>
