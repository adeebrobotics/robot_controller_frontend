<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Separator } from "$lib/components/ui/separator";
    
    // Status information
    let modelStatus = "Neural Genesis";
    let connectionStatus = "Connected";
    let memoryUsage = "2.3 GB";
    let responseTime = "42ms";
</script>

<div class="bg-muted/40 border-t flex items-center justify-between h-8 px-4 text-sm text-muted-foreground fixed bottom-0 left-14 right-0 z-10">
    <div class="flex items-center gap-3">
        <div class="flex items-center gap-1">
            <span class="font-medium">Model:</span>
            <span>{modelStatus}</span>
        </div>
        
        <Separator orientation="vertical" />
        
        <div class="flex items-center gap-1">
            <span class="font-medium">Status:</span>
            <Badge variant="outline" class="h-4 px-1 py-0 text-[10px] font-normal bg-green-500/10 text-green-600 border-green-600/20">
                {connectionStatus}
            </Badge>
        </div>
    </div>
    
    <div class="flex items-center gap-3">
        <div class="flex items-center gap-1">
            <span class="font-medium">Memory:</span>
            <span>{memoryUsage}</span>
        </div>
        
        <Separator orientation="vertical" />
        
        <div class="flex items-center gap-1">
            <span class="font-medium">Response:</span>
            <span>{responseTime}</span>
        </div>
    </div>
</div>
