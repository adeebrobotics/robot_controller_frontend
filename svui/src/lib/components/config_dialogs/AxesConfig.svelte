<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Separator } from "$lib/components/ui/separator";
  import { controller } from "$lib/stores/controller";
  
  // Get controller data from the store
  let controllerData;
  const unsubscribe = controller.subscribe(value => {
    controllerData = value;
  });
  
  // Cleanup subscription when component is destroyed
  import { onDestroy } from 'svelte';
  onDestroy(unsubscribe);
  
  // Sample axes data (would come from controller in real implementation)
  let axes = [
    { id: 1, name: 'Axis 1', type: 'Rotary', units: 'deg' },
    { id: 2, name: 'Axis 2', type: 'Linear', units: 'mm' }
  ];
</script>

<div class="grid gap-4 py-4">
  <div class="grid gap-2">
    <div class="flex justify-between items-center">
      <h3 class="text-lg font-medium">Configured Axes</h3>
      <Button size="sm" variant="outline">Add Axis</Button>
    </div>
    
    {#each axes as axis}
      <div class="border rounded-md p-3 grid gap-2">
        <div class="flex justify-between items-center">
          <h4 class="font-medium">{axis.name}</h4>
          <div class="flex gap-2">
            <Button size="sm" variant="outline">Edit</Button>
            <Button size="sm" variant="destructive">Remove</Button>
          </div>
        </div>
        <div class="text-sm text-muted-foreground">
          Type: {axis.type}, Units: {axis.units}
        </div>
      </div>
    {/each}
  </div>
  
  <Separator class="my-2" />
  
  <div class="flex justify-end gap-2">
    <Button variant="outline">Reset</Button>
    <Button>Save Configuration</Button>
  </div>
</div>
