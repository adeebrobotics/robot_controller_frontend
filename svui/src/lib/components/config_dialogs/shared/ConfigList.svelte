<script lang="ts">
  // Define props using Svelte 5 $props
  let { 
    items,
    onSelect,
    onAdd,
    onEdit,
    onRemoveLast,
    title = "Items",
    itemName = "Item",
    getItemContent = (item: any) => `${itemName} ${item.id}`
  } = $props<{
    items: any[];
    onSelect?: (data: { id: number | string, item: any }) => void;
    onAdd?: () => void;
    onEdit?: (data: { id: number | string, item: any }) => void;
    onRemoveLast?: (data: { id: number | string, item: any }) => void;
    title?: string;
    itemName?: string;
    getItemContent?: (item: any) => string;
  }>();


</script>
<div class="space-y-4">
  <div class="flex justify-between items-center">
    <h3 class="text-lg font-medium">
      {title}
    </h3>
    <button 
      class="px-3 py-1 text-sm border rounded-md hover:bg-muted/50"
      onclick={() => onAdd?.()}
    >
      Add {itemName}
    </button>
  </div>
  
  <div class="space-y-2">
    {#each items as item, index}
      <div class="border rounded-lg p-4 hover:bg-muted/50">
        <div class="flex justify-between">
          <button 
            type="button"
            class="text-left w-full cursor-pointer flex-grow bg-transparent border-0"
            onclick={() => onSelect?.({ id: item.id, item })}
          >
            {getItemContent(item)}
          </button>
          
          <div class="flex gap-2">
            <button 
              class="px-3 py-1 text-sm border rounded-md hover:bg-muted/50"
              onclick={(e) => { e.stopPropagation(); onEdit?.({ id: item.id, item }); }}
            >
              Edit
            </button>
            
            {#if index === items.length - 1}
              <button 
                class="px-3 py-1 text-sm border rounded-md bg-red-50 hover:bg-red-100 text-red-700"
                onclick={(e) => { e.stopPropagation(); onRemoveLast?.({ id: item.id, item }); }}
              >
                Remove
              </button>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>
</div>
