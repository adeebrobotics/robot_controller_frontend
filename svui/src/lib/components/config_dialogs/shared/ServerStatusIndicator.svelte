<!-- A small component to show server connection status -->
<script lang="ts">
    import { Badge } from "$lib/components/ui/badge";
    import { Tooltip, TooltipContent, TooltipTrigger } from "$lib/components/ui/tooltip";
    import { ConfigSource } from "$lib/api/config";

    export let connected: boolean;
    export let source: ConfigSource;
    export let error: string | undefined = undefined;
</script>

<div class="flex items-center gap-2">
    <Tooltip>
        <TooltipTrigger>
            <Badge variant={connected ? "default" : "destructive"} class="cursor-help">
                {source === ConfigSource.UI ? "UI Server" : "Robot Controller"}
            </Badge>
        </TooltipTrigger>
        <TooltipContent>
            {#if connected}
                Connected to {source === ConfigSource.UI ? "UI Server" : "Robot Controller"}
            {:else}
                {error || `Not connected to ${source === ConfigSource.UI ? "UI Server" : "Robot Controller"}`}
            {/if}
        </TooltipContent>
    </Tooltip>
</div>

<style>
    /* Add any custom styles here */
</style>
