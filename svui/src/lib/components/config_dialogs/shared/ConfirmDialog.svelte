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
  } = $props<{
    open?: boolean;
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    destructive?: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
    onOpenChange?: (isOpen: boolean) => void;
  }>();
  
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
    <div class="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
      <div class="mb-4">
        <h3 class="text-lg font-semibold">{title}</h3>
        <p class="text-gray-500 mt-2">{message}</p>
      </div>
      
      <div class="flex justify-end gap-3">
        <button 
          class="px-3 py-1 text-sm border rounded-md hover:bg-muted/50"
          onclick={handleClose}
        >
          {cancelLabel}
        </button>
        
        <button 
          class={destructive ? 
            "px-3 py-1 text-sm border rounded-md bg-red-50 hover:bg-red-100 text-red-700" : 
            "px-3 py-1 text-sm border rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700"
          }
          onclick={handleConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
