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
  
  // Sample groups data (would come from controller in real implementation)
  let groups = [
    { id: 1, name: 'Robot Arm', type: '6-Axis', axes: ['Axis 1', 'Axis 2', 'Axis 3', 'Axis 4', 'Axis 5', 'Axis 6'] },
    { id: 2, name: 'XY Table', type: '2-Axis', axes: ['X Axis', 'Y Axis'] }
  ];
</script>

<div class="grid gap-4 py-4">
  <div class="grid gap-2">
    <div class="flex justify-between items-center">
      <h3 class="text-lg font-medium">Configured Groups</h3>
      <Button size="sm" variant="outline">Add Group</Button>
    </div>
    
    {#each groups as group}
      <div class="border rounded-md p-3 grid gap-2">
        <div class="flex justify-between items-center">
          <h4 class="font-medium">{group.name}</h4>
          <div class="flex gap-2">
            <Button size="sm" variant="outline">Edit</Button>
            <Button size="sm" variant="destructive">Remove</Button>
          </div>
        </div>
        <div class="text-sm text-muted-foreground">
          Type: {group.type}
        </div>
        <div class="text-sm text-muted-foreground">
          Axes: {group.axes.join(', ')}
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
