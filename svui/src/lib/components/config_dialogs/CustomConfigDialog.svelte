<script lang="ts">
  import * as Dialog from "$lib/components/ui/dialog";
  import { Button } from "$lib/components/ui/button";

  export let open = false;
  export let title: string;
  export let description: string;

  function handleClose() {
    open = false;
  }
</script>

<Dialog.Root bind:open on:close={handleClose}>
  <slot name="trigger" />

  <Dialog.Content>
    <Dialog.Header>
      <div class="flex flex-col gap-4">
        <div>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>{description}</Dialog.Description>
        </div>
        <slot name="header-content" />
      </div>
    </Dialog.Header>
    <slot name="content" />
  </Dialog.Content>
</Dialog.Root>

<style>
  /* Add any custom styles here */
</style>
