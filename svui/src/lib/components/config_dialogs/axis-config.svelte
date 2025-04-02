<script lang="ts">
  import * as Card from "$lib/components/ui/card";
  import { Input } from "$lib/components/ui/input";
  import { Label } from "$lib/components/ui/label";
  import { Button } from "$lib/components/ui/button";
  import * as Select from "$lib/components/ui/select";

  let { config = {
    enco_offst: 0,
    gear_ratio: 1.0,
    direction: 'straight',
    network_idx: 0
  }, editEnabled = false, newConfig = false, item } = $props();

  function update(config: any) {
    console.log("Updating configuration", config);
  }
  function create(new_config: any) {
    console.log("Creating configuration", new_config);
  }
  function cancel() {}

  const directionOptions = [
    { label: 'Straight', value: 'straight' },
    { label: 'Reverse', value: 'reverse' }
  ];

  function handleUpdate() {
    update({ config });
  }

  function handleCreate() {
    create({ config });
  }

  function handleCancel() {
    cancel();
  }
</script>

<Card.Root>
  <Card.Content class="pt-6">
    <div class="grid grid-cols-2 gap-4">
      <div class="space-y-2">
        <Label for="encoder-offset">Encoder Offset</Label>
        <Input 
          id="encoder-offset" 
          type="number" 
          bind:value={config.enco_offst} 
          step="1" 
          disabled={!editEnabled} 
        />
      </div>
      
      <div class="space-y-2">
        <Label for="gear-ratio">Gear Ratio</Label>
        <Input 
          id="gear-ratio" 
          type="number" 
          bind:value={config.gear_ratio} 
          step="0.1" 
          disabled={!editEnabled} 
        />
      </div>
      
      <div class="space-y-2">
        <Label for="direction">Direction</Label>
        <Select.Root disabled={!editEnabled} 
          selected={config.direction}
          onSelectedChange={(v) => config.direction = v}>
          <Select.Trigger id="direction">
            <Select.Value placeholder="Select direction" />
          </Select.Trigger>
          <Select.Content>
            {#each directionOptions as option}
              <Select.Item value={option.value}>{option.label}</Select.Item>
            {/each}
          </Select.Content>
        </Select.Root>
      </div>
      
      <div class="space-y-2">
        <Label for="network-idx">Network Index</Label>
        <Input 
          id="network-idx" 
          type="number" 
          bind:value={config.network_idx} 
          step="1" 
          disabled={!editEnabled} 
        />
      </div>
    </div>

    {#if editEnabled}
      <div class="flex justify-end gap-2 mt-6">
        <Button variant="outline" on:click={handleCancel}>Cancel</Button>
        {#if newConfig}
          <Button on:click={handleCreate}>Create</Button>
        {:else}
          <Button on:click={handleUpdate}>Update</Button>
        {/if}
      </div>
    {/if}
  </Card.Content>
</Card.Root>
