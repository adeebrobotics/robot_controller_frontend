<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { Button } from "$lib/components/ui/button/index.js";
    import { Input } from "$lib/components/ui/input/index.js";
    import { Label } from "$lib/components/ui/label/index.js";
    import ArrowUp from "lucide-svelte/icons/arrow-up";
    import ArrowDown from "lucide-svelte/icons/arrow-down";
    import ArrowLeft from "lucide-svelte/icons/arrow-left";
    import ArrowRight from "lucide-svelte/icons/arrow-right";
    import RotateCcw from "lucide-svelte/icons/rotate-ccw";
    import RotateCw from "lucide-svelte/icons/rotate-cw";
</script>

<div class="bg-muted/50 relative flex h-full flex-col rounded-xl p-4">
    <Badge variant="outline" class="absolute right-3 top-3">Jog Control</Badge>
    
    <div class="mb-4">
        <h3 class="text-lg font-medium">Robot Jog Controls</h3>
        <p class="text-sm text-muted-foreground">Manually control robot position and orientation</p>
    </div>
    
    <div class="flex-1 overflow-auto">
        <div class="grid grid-cols-2 gap-6">
            <div class="space-y-4">
                <h4 class="font-medium">Position Control</h4>
                
                <div class="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
                    <div></div>
                    <Button variant="outline" size="icon">
                        <ArrowUp class="size-4" />
                    </Button>
                    <div></div>
                    
                    <Button variant="outline" size="icon">
                        <ArrowLeft class="size-4" />
                    </Button>
                    <div class="flex items-center justify-center text-xs font-medium">X/Y</div>
                    <Button variant="outline" size="icon">
                        <ArrowRight class="size-4" />
                    </Button>
                    
                    <div></div>
                    <Button variant="outline" size="icon">
                        <ArrowDown class="size-4" />
                    </Button>
                    <div></div>
                </div>
                
                <div class="flex justify-center gap-4 mt-4">
                    <Button variant="outline" size="icon">
                        <ArrowUp class="size-4" />
                    </Button>
                    <div class="flex items-center text-xs font-medium">Z</div>
                    <Button variant="outline" size="icon">
                        <ArrowDown class="size-4" />
                    </Button>
                </div>
            </div>
            
            <div class="space-y-4">
                <h4 class="font-medium">Orientation Control</h4>
                
                <div class="space-y-3">
                    <div class="flex items-center gap-2">
                        <Label class="w-12">Pitch</Label>
                        <Button variant="outline" size="icon">
                            <RotateCcw class="size-4" />
                        </Button>
                        <Input type="number" value="0" class="w-20" />
                        <Button variant="outline" size="icon">
                            <RotateCw class="size-4" />
                        </Button>
                    </div>
                    
                    <div class="flex items-center gap-2">
                        <Label class="w-12">Yaw</Label>
                        <Button variant="outline" size="icon">
                            <RotateCcw class="size-4" />
                        </Button>
                        <Input type="number" value="0" class="w-20" />
                        <Button variant="outline" size="icon">
                            <RotateCw class="size-4" />
                        </Button>
                    </div>
                    
                    <div class="flex items-center gap-2">
                        <Label class="w-12">Roll</Label>
                        <Button variant="outline" size="icon">
                            <RotateCcw class="size-4" />
                        </Button>
                        <Input type="number" value="0" class="w-20" />
                        <Button variant="outline" size="icon">
                            <RotateCw class="size-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
