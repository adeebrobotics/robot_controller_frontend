<script lang="ts">
  // Props
  let { 
    open = $bindable(false),
    title = "Confirm",
    message = "Are you sure?",
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    destructive = true,
    onConfirm,
    onCancel,
    onOpenChange
  }: {
    open?: boolean;
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
    onOpenChange?: (isOpen: boolean) => void;
  } = $props();
  
  // Handle dialog close
  function handleClose() {
    open = false;
    onOpenChange?.(false);
    onCancel?.();
  }
  
  // Handle confirm action
  function handleConfirm() {
    open = false;
    onOpenChange?.(false);
    onConfirm?.();
  }
</script>

<!-- Simple dialog implementation -->
{#if open}
  <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
    <div class="bg-background text-foreground rounded-lg p-6 max-w-md w-full shadow-xl border border-border">
      <div class="mb-4">
        <h3 class="text-lg font-semibold">{title}</h3>
        <p class="text-muted-foreground mt-2">{message}</p>
      </div>
      
      <div class="flex justify-end gap-3">
        <button 
          class="px-3 py-1 text-sm border border-border rounded-md hover:bg-muted/50"
          onclick={handleClose}
        >
          {cancelLabel}
        </button>
        
        <button 
          class={destructive ? 
            "px-3 py-1 text-sm border border-destructive/30 rounded-md bg-destructive/10 hover:bg-destructive/20 text-destructive" : 
            "px-3 py-1 text-sm border border-primary/30 rounded-md bg-primary/10 hover:bg-primary/20 text-primary"
          }
          onclick={handleConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
