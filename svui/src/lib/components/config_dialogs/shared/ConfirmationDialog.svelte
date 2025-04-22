<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog";
  import { Button } from "$lib/components/ui/button";
  
  export let open = false;
  export let title = 'Confirm Action';
  export let message = 'Are you sure you want to proceed?';
  export let confirmText = 'Confirm';
  export let cancelText = 'Cancel';
  export let confirmVariant: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' = 'destructive';
  export let onConfirm: () => void;
  export let onCancel: () => void;
</script>

<Dialog.Root bind:open>
  <Dialog.Content>
    <Dialog.Header>
      <Dialog.Title>{title}</Dialog.Title>
    </Dialog.Header>
    
    <div class="py-4">
      <p>{message}</p>
    </div>
    
    <Dialog.Footer>
      <Button variant="outline" on:click={onCancel}>{cancelText}</Button>
      <Button variant={confirmVariant} on:click={onConfirm}>{confirmText}</Button>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
