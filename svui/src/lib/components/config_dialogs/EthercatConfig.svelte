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
</script>

<div class="grid gap-4 py-4">
  <div class="grid gap-2">
    <Label for="ethercat-master">EtherCAT Master</Label>
    <Input id="ethercat-master" placeholder="Master IP Address" />
  </div>
  
  <div class="grid gap-2">
    <Label for="ethercat-cycle-time">Cycle Time (μs)</Label>
    <Input id="ethercat-cycle-time" type="number" placeholder="1000" />
  </div>
  
  <Separator class="my-2" />
  
  <div class="flex justify-end gap-2">
    <Button variant="outline">Reset</Button>
    <Button>Save Configuration</Button>
  </div>
</div>
