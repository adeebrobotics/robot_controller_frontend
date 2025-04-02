<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Input } from "$lib/components/ui/input/index.js";
    import Search from "lucide-svelte/icons/search";
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl p-4">
    <Badge variant="outline" class="absolute right-3 top-3">Documentation</Badge>
    
    <div class="mb-4">
        <h3 class="text-lg font-medium">Robot Controller Documentation</h3>
        <p class="text-sm text-muted-foreground">Reference guides and tutorials</p>
    </div>
    
    <div class="relative mb-4">
        <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input type="search" placeholder="Search documentation..." class="pl-8" />
    </div>
    
    <div class="flex-1 overflow-auto">
        <div class="space-y-4">
            <div class="rounded-lg border p-3">
                <h4 class="font-medium">Getting Started</h4>
                <p class="text-sm text-muted-foreground">Learn the basics of robot control</p>
            </div>
            
            <div class="rounded-lg border p-3">
                <h4 class="font-medium">Scripting Reference</h4>
                <p class="text-sm text-muted-foreground">Complete API documentation</p>
            </div>
            
            <div class="rounded-lg border p-3">
                <h4 class="font-medium">Jog Controls</h4>
                <p class="text-sm text-muted-foreground">Manual positioning guide</p>
            </div>
            
            <div class="rounded-lg border p-3">
                <h4 class="font-medium">Troubleshooting</h4>
                <p class="text-sm text-muted-foreground">Common issues and solutions</p>
            </div>
            
            <div class="rounded-lg border p-3">
                <h4 class="font-medium">Safety Guidelines</h4>
                <p class="text-sm text-muted-foreground">Important safety information</p>
            </div>
        </div>
    </div>
</div>
