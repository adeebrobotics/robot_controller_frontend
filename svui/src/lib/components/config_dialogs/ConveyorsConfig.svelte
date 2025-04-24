<script lang="ts">
  import type { Conveyor, Controller } from '$lib/types/controller.types';
  import { controller } from '$lib/stores/controller';
  import { onMount } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { Label } from '$lib/components/ui/label';
  import { Card } from '$lib/components/ui/card';
  import * as AlertDialog from '$lib/components/ui/alert-dialog';

  const dispatch = createEventDispatcher<{
    selectItem: { id: string };
    returnToList: void;
  }>();

  export let selectedItemId: string | null = null;

  let controllerData: Controller;
  let conveyors: Conveyor[] = [];
  let editingConveyor: Conveyor | null = null;
  let validationErrors: string[] = [];

  // Subscribe to controller store
  controller.subscribe((data) => {
    if (data) {
      controllerData = data;
      conveyors = data.conveyors || [];

      if (selectedItemId) {
        editingConveyor = conveyors.find((c) => c.id === selectedItemId) || null;
      }
    }
  });

  function showEditView(conveyor?: Conveyor) {
    if (conveyor) {
      editingConveyor = { ...conveyor };
      dispatch('selectItem', { id: conveyor.id });
    } else {
      editingConveyor = {
        id: crypto.randomUUID(),
        width: 0,
        length: 0,
        cam_idx_vec: [],
        pos: [0, 0, 0, 0, 0, 0],
        descend_dist: 0,
        end_eff_delay: 0
      };
      dispatch('selectItem', { id: editingConveyor.id });
    }
  }

  function validateConveyorConfig(conveyor: Conveyor): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (conveyor.width <= 0) errors.push("Width must be greater than 0");
    if (conveyor.length <= 0) errors.push("Length must be greater than 0");
    if (conveyor.descend_dist < 0) errors.push("Descend distance cannot be negative");
    if (conveyor.end_eff_delay < 0) errors.push("End effector delay cannot be negative");

    return {
      valid: errors.length === 0,
      errors
    };
  }

  function saveConveyor() {
    if (!editingConveyor) return;

    const conveyorValidation = validateConveyorConfig(editingConveyor);
    if (!conveyorValidation.valid) {
      validationErrors = conveyorValidation.errors;
      return;
    }

    const newConveyors = selectedItemId
      ? conveyors.map((c) => (c.id === selectedItemId ? editingConveyor : c)).filter((c): c is Conveyor => c !== null)
      : [...conveyors, editingConveyor].filter((c): c is Conveyor => c !== null);

    controller.update(current => ({
      ...current,
      conveyors: newConveyors
    }));

    returnToList();
  }

  function confirmDelete() {
    if (!editingConveyor) return;

    const newConveyors = conveyors.filter((c) => c.id !== editingConveyor?.id);
    controller.update(current => ({
      ...current,
      conveyors: newConveyors
    }));

    returnToList();
  }

  function returnToList() {
    editingConveyor = null;
    validationErrors = [];
    dispatch('returnToList');
  }
</script>

{#if !selectedItemId}
  <!-- List View -->
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <h2 class="text-lg font-semibold">Conveyors</h2>
      <Button on:click={() => showEditView()}>Add Conveyor</Button>
    </div>

    <div class="grid gap-4">
      {#each conveyors as conveyor (conveyor.id)}
        <Card class="p-4">
          <div class="flex justify-between items-center">
            <div>
              <h3 class="font-medium">Conveyor {conveyor.id}</h3>
              <p class="text-sm text-muted-foreground">
                {conveyor.width}mm x {conveyor.length}mm
              </p>
            </div>
            <Button variant="outline" on:click={() => showEditView(conveyor)}>
              Edit
            </Button>
          </div>
        </Card>
      {/each}
    </div>
  </div>
{:else}
  <!-- Edit View -->
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <h2 class="text-lg font-semibold">
        {selectedItemId ? 'Edit' : 'Add'} Conveyor
      </h2>
      <Button variant="outline" on:click={returnToList}>Back to List</Button>
    </div>

    {#if validationErrors.length > 0}
      <div class="bg-destructive/15 text-destructive p-3 rounded-md">
        <ul class="list-disc list-inside">
          {#each validationErrors as error}
            <li>{error}</li>
          {/each}
        </ul>
      </div>
    {/if}

    <div class="grid gap-4">
      <div class="grid gap-2">
        <Label for="width">Width (mm)</Label>
        <Input
          type="number"
          id="width"
          bind:value={editingConveyor!.width}
        />
      </div>

      <div class="grid gap-2">
        <Label for="length">Length (mm)</Label>
        <Input
          type="number"
          id="length"
          bind:value={editingConveyor!.length}
        />
      </div>

      <div class="grid gap-2">
        <Label for="descend_dist">Descend Distance (mm)</Label>
        <Input
          type="number"
          id="descend_dist"
          bind:value={editingConveyor!.descend_dist}
        />
      </div>

      <div class="grid gap-2">
        <Label for="end_eff_delay">End Effector Delay (s)</Label>
        <Input
          type="number"
          id="end_eff_delay"
          bind:value={editingConveyor!.end_eff_delay}
        />
      </div>

      <div class="flex justify-between mt-6">
        <AlertDialog.Root>
          <AlertDialog.Trigger asChild>
            <Button variant="destructive">Delete</Button>
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Overlay class="fixed inset-0 bg-black/50" />
            <AlertDialog.Content class="fixed left-[50%] top-[50%] max-h-[85vh] w-[90vw] max-w-[500px] translate-x-[-50%] translate-y-[-50%] rounded-[6px] bg-white p-[25px] shadow-[hsl(206_22%_7%_/_35%)_0px_10px_38px_-10px,_hsl(206_22%_7%_/_20%)_0px_10px_20px_-15px] focus:outline-none">
              <AlertDialog.Header>
                <AlertDialog.Title class="text-lg font-semibold">
                  Are you sure?
                </AlertDialog.Title>
                <AlertDialog.Description class="text-muted-foreground mt-2">
                  This action cannot be undone. This will permanently delete this conveyor configuration.
                </AlertDialog.Description>
              </AlertDialog.Header>
              <AlertDialog.Footer class="mt-4 flex justify-end gap-3">
                <AlertDialog.Cancel asChild>
                  <Button variant="outline">Cancel</Button>
                </AlertDialog.Cancel>
                <AlertDialog.Action asChild>
                  <Button variant="destructive" on:click={confirmDelete}>Delete</Button>
                </AlertDialog.Action>
              </AlertDialog.Footer>
            </AlertDialog.Content>
          </AlertDialog.Portal>
        </AlertDialog.Root>
        <Button on:click={saveConveyor}>Save</Button>
      </div>
    </div>
  </div>
{/if}
