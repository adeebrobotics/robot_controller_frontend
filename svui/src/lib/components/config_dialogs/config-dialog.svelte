<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog";
  import * as Tabs from "$lib/components/ui/tabs";
  import { Button } from "$lib/components/ui/button";

  let { 
    open = false, 
    title = "Configuration", 
    description = "Configure robot components", 
    items = [], 
    activeTab = "",
    onRead = () => {},
    onWrite = () => {},
    onClose = () => {}
  } = $props();

  function handleRead() {
    onRead();
  }

  function handleWrite() {
    onWrite();
  }

  function handleClose() {
    onClose();

  
  }
</script>

<Dialog.Root {open} on:close={handleClose}>
  <Dialog.Content class="sm:max-w-[700px]">
    <Dialog.Header>
      <Dialog.Title>{title}</Dialog.Title>
      <Dialog.Description>{description}</Dialog.Description>
    </Dialog.Header>
    
    <div class="flex justify-between items-center mb-4">
      <div></div>
      <div class="flex gap-2">
        <Button variant="outline" on:click={handleRead}>Read</Button>
        <Button variant="outline" on:click={handleWrite}>Write</Button>
      </div>
    </div>

    {#if items.length > 0}
      <Tabs.Root value={activeTab} class="w-full">
        <Tabs.List class="grid" style="grid-template-columns: repeat({items.length}, minmax(0, 1fr));">
          {#each items as item}
            <Tabs.Trigger value={item.id}>{item.name}</Tabs.Trigger>
          {/each}
        </Tabs.List>
        
        {#each items as item}
          <Tabs.Content value={item.id} class="mt-4">
            <item.component {...item.props} />
          </Tabs.Content>
        {/each}
      </Tabs.Root>
    {:else}
      <div class="p-4 text-center">
        <p>No items to configure</p>
      </div>
    {/if}
  </Dialog.Content>
</Dialog.Root>
