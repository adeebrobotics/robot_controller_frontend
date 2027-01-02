<script lang="ts">
  import * as Dialog from '$lib/components/ui/dialog';
  import { SHORTCUTS } from '$lib/services/shortcut.service';

  interface Props {
    open: boolean;
    onOpenChange?: (open: boolean) => void;
  }

  let { open, onOpenChange }: Props = $props();
</script>

<Dialog.Root {open} {onOpenChange}>
  <Dialog.Content class="max-w-md">
    <Dialog.Header>
      <Dialog.Title>Keyboard shortcuts</Dialog.Title>
      <Dialog.Description>
        Desktop shortcuts for safe controller navigation and script saving.
      </Dialog.Description>
    </Dialog.Header>
    <div class="grid gap-2">
      {#each SHORTCUTS as shortcut}
        <div class="flex items-center justify-between gap-4 rounded-md border px-3 py-2">
          <span class="text-sm">{shortcut.description}</span>
          <kbd class="rounded border bg-muted px-2 py-1 text-xs font-medium">{shortcut.keys}</kbd>
        </div>
      {/each}
    </div>
    <p class="text-xs text-muted-foreground">
      Shortcuts are disabled while typing in text fields. Ctrl+S remains available in the script editors.
    </p>
  </Dialog.Content>
</Dialog.Root>
