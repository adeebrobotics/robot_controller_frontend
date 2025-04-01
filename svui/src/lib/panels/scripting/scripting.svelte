<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import { Textarea } from "$lib/components/ui/textarea/index.js";
    import Play from "lucide-svelte/icons/play";
    import Save from "lucide-svelte/icons/save";
</script>

<div class="bg-muted/50 relative flex h-full flex-col rounded-xl p-4">
    <Badge variant="outline" class="absolute right-3 top-3">Scripting</Badge>
    
    <div class="mb-4">
        <h3 class="text-lg font-medium">Robot Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute robot control scripts</p>
    </div>
    
    <div class="flex-1 overflow-auto">
        <Textarea 
            class="font-mono h-full min-h-[300px] resize-none" 
            placeholder="// Write your robot control script here\n\nmove(x: 10, y: 20, z: 0);\nrotate(pitch: 45, yaw: 0, roll: 0);\ngripper.open();\nwait(2000);  // Wait 2 seconds\ngripper.close();\n"
        />
    </div>
    
    <div class="flex justify-end gap-2 mt-4">
        <Button variant="outline">
            <Save class="size-4 mr-2" />
            Save
        </Button>
        <Button>
            <Play class="size-4 mr-2" />
            Run Script
        </Button>
    </div>
</div>
