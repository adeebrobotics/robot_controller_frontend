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
  
  // Sample parts data (would come from controller in real implementation)
  let parts = [
    { id: 1, name: 'Part A', dimensions: '100x50x25', weight: 250, material: 'Plastic' },
    { id: 2, name: 'Part B', dimensions: '75x75x30', weight: 500, material: 'Metal' }
  ];
</script>

<div class="grid gap-4 py-4">
  <div class="grid gap-2">
    <div class="flex justify-between items-center">
      <h3 class="text-lg font-medium">Configured Parts</h3>
      <Button size="sm" variant="outline">Add Part</Button>
    </div>
    
    {#each parts as part}
      <div class="border rounded-md p-3 grid gap-2">
        <div class="flex justify-between items-center">
          <h4 class="font-medium">{part.name}</h4>
          <div class="flex gap-2">
            <Button size="sm" variant="outline">Edit</Button>
            <Button size="sm" variant="destructive">Remove</Button>
          </div>
        </div>
        <div class="text-sm text-muted-foreground">
          Dimensions: {part.dimensions} mm, Weight: {part.weight} g, Material: {part.material}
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
