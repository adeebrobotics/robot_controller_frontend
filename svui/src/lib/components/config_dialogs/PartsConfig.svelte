<script lang="ts">
  import type { Part, Controller } from '$lib/types/controller.types';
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
  let parts: Part[] = [];
  let editingPart: Part | null = null;
  let validationErrors: string[] = [];

  // Subscribe to controller store
  controller.subscribe((data) => {
    if (data) {
      controllerData = data;
      parts = data.parts || [];

      if (selectedItemId) {
        editingPart = parts.find((p) => p.id === selectedItemId) || null;
      }
    }
  });

  function showEditView(part?: Part) {
    if (part) {
      editingPart = { ...part };
      dispatch('selectItem', { id: part.id });
    } else {
      editingPart = {
        id: crypto.randomUUID(),
        width: 0,
        length: 0,
        height: 0,
        mass: 0,
        inertia_zz: 0,
        label: '',
        max_linear_error: 0
      };
      dispatch('selectItem', { id: editingPart.id });
    }
  }

  function validatePartConfig(part: Part): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (part.width <= 0) errors.push("Width must be greater than 0");
    if (part.length <= 0) errors.push("Length must be greater than 0");
    if (part.height <= 0) errors.push("Height must be greater than 0");
    if (part.mass <= 0) errors.push("Mass must be greater than 0");
    if (part.inertia_zz < 0) errors.push("Inertia cannot be negative");
    if (!part.label.trim()) errors.push("Label is required");
    if (part.max_linear_error < 0) errors.push("Maximum linear error cannot be negative");

    return {
      valid: errors.length === 0,
      errors
    };
  }

  function savePart() {
    if (!editingPart) return;

    const partValidation = validatePartConfig(editingPart);
    if (!partValidation.valid) {
      validationErrors = partValidation.errors;
      return;
    }

    const newParts = selectedItemId
      ? parts.map((p) => (p.id === selectedItemId ? editingPart : p)).filter((p): p is Part => p !== null)
      : [...parts, editingPart].filter((p): p is Part => p !== null);

    controller.update(current => ({
      ...current,
      parts: newParts
    }));

    returnToList();
  }

  function confirmDelete() {
    if (!editingPart) return;

    const newParts = parts.filter((p) => p.id !== editingPart?.id);
    controller.update(current => ({
      ...current,
      parts: newParts
    }));

    returnToList();
  }

  function returnToList() {
    editingPart = null;
    validationErrors = [];
    dispatch('returnToList');
  }
</script>

{#if !selectedItemId}
  <!-- List View -->
  <div class="space-y-4">
    <div class="flex justify-between items-center">
      <h2 class="text-lg font-semibold">Parts</h2>
      <Button on:click={() => showEditView()}>Add Part</Button>
    </div>

    <div class="grid gap-4">
      {#each parts as part (part.id)}
        <Card class="p-4">
          <div class="flex justify-between items-center">
            <div>
              <h3 class="font-medium">{part.label}</h3>
              <p class="text-sm text-muted-foreground">
                {part.width}mm x {part.length}mm x {part.height}mm
              </p>
            </div>
            <Button variant="outline" on:click={() => showEditView(part)}>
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
        {selectedItemId ? 'Edit' : 'Add'} Part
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
        <Label for="label">Label</Label>
        <Input
          type="text"
          id="label"
          bind:value={editingPart!.label}
        />
      </div>

      <div class="grid gap-2">
        <Label for="width">Width (mm)</Label>
        <Input
          type="number"
          id="width"
          bind:value={editingPart!.width}
        />
      </div>

      <div class="grid gap-2">
        <Label for="length">Length (mm)</Label>
        <Input
          type="number"
          id="length"
          bind:value={editingPart!.length}
        />
      </div>

      <div class="grid gap-2">
        <Label for="height">Height (mm)</Label>
        <Input
          type="number"
          id="height"
          bind:value={editingPart!.height}
        />
      </div>

      <div class="grid gap-2">
        <Label for="mass">Mass (kg)</Label>
        <Input
          type="number"
          id="mass"
          bind:value={editingPart!.mass}
        />
      </div>

      <div class="grid gap-2">
        <Label for="inertia_zz">Inertia Z-axis</Label>
        <Input
          type="number"
          id="inertia_zz"
          bind:value={editingPart!.inertia_zz}
        />
      </div>

      <div class="grid gap-2">
        <Label for="max_linear_error">Max Linear Error (mm)</Label>
        <Input
          type="number"
          id="max_linear_error"
          bind:value={editingPart!.max_linear_error}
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
                  This action cannot be undone. This will permanently delete this part configuration.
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
        <Button on:click={savePart}>Save</Button>
      </div>
    </div>
  </div>
{/if}
