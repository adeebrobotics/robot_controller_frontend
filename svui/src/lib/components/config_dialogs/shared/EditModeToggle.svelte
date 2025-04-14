<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  
  export let editMode = false;
  export let hasChanges = false;
  export let onSave: () => void;
  export let onReset: () => void;
  export let onCancel: () => void = () => editMode = false;
  export let saving = false;
  export let disabled = false;
</script>

<div class="edit-mode-toggle flex gap-2 justify-end">
  {#if !editMode}
    <Button on:click={() => editMode = true} {disabled}>Edit</Button>
  {:else if hasChanges}
    <Button variant="outline" on:click={onReset} disabled={saving || disabled}>Reset</Button>
    <Button variant="default" on:click={onSave} disabled={saving || disabled}>
      {saving ? 'Saving...' : 'Save'}
    </Button>
  {:else}
    <Button variant="outline" on:click={onCancel} {disabled}>Cancel</Button>
  {/if}
</div>
