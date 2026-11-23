<script lang="ts">
  let { 
    items,
    onSelect,
    onAdd,
    onEdit,
    onRemoveLast,
    title = "Items",
    itemName = "Item",
    getItemContent = (item: any, index: number) => `${itemName} ${index}`
  } = $props<{
    items: any[];
    onSelect?: (uid: string, item: any, index: number) => void;
    onAdd?: () => void;
    onEdit?: (uid: string, item: any, index: number) => void;
    onRemoveLast?: (uid: string, item: any, index: number) => void;
    title?: string;
    itemName?: string;
    getItemContent?: (item: any, index: number) => string;
  }>();
</script>
 
<div class="space-y-4">
  <div class="flex justify-between items-center">
    <h3 class="text-lg font-medium">{title}</h3>
    <button 
      class="px-3 py-1 text-sm border rounded-md hover:bg-muted/50"
      onclick={() => onAdd?.()}
    >
      Add {itemName}
    </button>
  </div>
  
  <div class="space-y-2">
    {#each items as item, index (item._uid)}
      <div class="border rounded-lg p-4 hover:bg-muted/50">
        <div class="flex justify-between">
          <button 
            type="button"
            class="text-left w-full cursor-pointer flex-grow bg-transparent border-0"
            onclick={() => onSelect?.(item._uid, item, index)}
          >
            {getItemContent(item, index)}
          </button>
          
          <div class="flex gap-2">
            <button 
              class="px-3 py-1 text-sm border rounded-md hover:bg-muted/50"
              onclick={(e) => { 
                e.stopPropagation(); 
                onEdit?.(item._uid, item, index); 
              }}
            >
              Edit
            </button>
            
            {#if index === items.length - 1}
              <button 
                class="px-3 py-1 text-sm border border-destructive/30 rounded-md bg-destructive/10 hover:bg-destructive/20 text-destructive"
                onclick={(e) => { 
                  e.stopPropagation(); 
                  onRemoveLast?.(item._uid, item, index); 
                }}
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
