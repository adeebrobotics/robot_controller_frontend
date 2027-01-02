<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Dialog as DialogPrimitive } from 'bits-ui';
  import * as Dialog from '$lib/components/ui/dialog';
  import { Button } from '$lib/components/ui/button';
  import { PanelLeftClose, X as XIcon } from '@lucide/svelte';
  import { ui } from '$lib/stores/system/ui.svelte';

  interface Props {
    panel: string;
    title: string;
    contentClass?: string;
    modal?: boolean;
    draggable?: boolean;
    resizable?: boolean;
    hideHeader?: boolean;
    initialWidth?: number;
    initialHeight?: number;
    minWidth?: number;
    minHeight?: number;
    children: Snippet;
  }

  let {
    panel,
    title,
    contentClass = '',
    modal = true,
    draggable = true,
    resizable = false,
    hideHeader = false,
    initialWidth = 600,
    initialHeight = 500,
    minWidth = 380,
    minHeight = 280,
    children
  }: Props = $props();

  let isOpen = $derived(ui.isDialogOpen(panel));

  let dialogElement = $state<HTMLElement | null>(null);

  // Top-left screen coordinates
  let posX = $state<number | null>(null);
  let posY = $state<number | null>(null);

  // Width and height
  let width = $state<number | null>(null);
  let height = $state<number | null>(null);

  // Interaction tracking (shields children during drag/resize)
  let isInteracting = $state(false);

  // Initialize position and size when opened
  $effect(() => {
    if (isOpen) {
      if (width === null) width = initialWidth;
      if (height === null) height = initialHeight;

      if (posX === null || posY === null) {
        const curW = width ?? initialWidth;
        const curH = height ?? initialHeight;
        posX = Math.max(20, Math.round((window.innerWidth - curW) / 2));
        posY = Math.max(20, Math.round((window.innerHeight - curH) / 2));
      }
    }
  });

  function handleOpenChange(open: boolean) {
    ui.setDialogOpen(panel, open);
  }

  function handleDock() {
    ui.dock(panel);
  }

  // --- High-Performance Drag Engine ---
  function startDrag(e: PointerEvent) {
    if (!draggable || ui.compactMode() || !dialogElement) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('input')) return;

    const header = e.currentTarget as HTMLElement;
    header.setPointerCapture(e.pointerId);

    isInteracting = true;

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX = posX ?? Math.round((window.innerWidth - (width ?? initialWidth)) / 2);
    const startPosY = posY ?? Math.round((window.innerHeight - (height ?? initialHeight)) / 2);

    let currentX = startPosX;
    let currentY = startPosY;
    let rafId: number | null = null;

    function onPointerMove(ev: PointerEvent) {
      const dx = ev.clientX - startMouseX;
      const dy = ev.clientY - startMouseY;

      // Keep title bar within viewport boundaries
      const maxPosX = window.innerWidth - 80;
      const maxPosY = window.innerHeight - 40;

      currentX = Math.max(-((width ?? initialWidth) - 80), Math.min(maxPosX, startPosX + dx));
      currentY = Math.max(0, Math.min(maxPosY, startPosY + dy));

      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          if (dialogElement) {
            dialogElement.style.left = `${currentX}px`;
            dialogElement.style.top = `${currentY}px`;
          }
          rafId = null;
        });
      }
    }

    function onPointerUp(ev: PointerEvent) {
      header.releasePointerCapture(ev.pointerId);
      header.removeEventListener('pointermove', onPointerMove);
      header.removeEventListener('pointerup', onPointerUp);
      header.removeEventListener('pointercancel', onPointerUp);

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (dialogElement) {
        dialogElement.style.left = `${currentX}px`;
        dialogElement.style.top = `${currentY}px`;
      }

      posX = currentX;
      posY = currentY;
      isInteracting = false;
    }

    header.addEventListener('pointermove', onPointerMove);
    header.addEventListener('pointerup', onPointerUp);
    header.addEventListener('pointercancel', onPointerUp);
    e.preventDefault();
  }

  // --- High-Performance Bottom-Right Resize Engine ---
  function startResize(e: PointerEvent) {
    if (!resizable || ui.compactMode() || !dialogElement) return;

    const handle = e.currentTarget as HTMLElement;
    handle.setPointerCapture(e.pointerId);

    isInteracting = true;

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startW = width ?? dialogElement.offsetWidth;
    const startH = height ?? dialogElement.offsetHeight;

    // Top-left corner coordinates stay RIGIDLY CONSTANT
    const curPosX = posX ?? dialogElement.offsetLeft;
    const curPosY = posY ?? dialogElement.offsetTop;

    let currentW = startW;
    let currentH = startH;
    let rafId: number | null = null;

    function onPointerMove(ev: PointerEvent) {
      const dw = ev.clientX - startMouseX;
      const dh = ev.clientY - startMouseY;

      // Allow expansion up to screen edges
      const maxW = window.innerWidth - curPosX - 16;
      const maxH = window.innerHeight - curPosY - 16;

      currentW = Math.max(minWidth, Math.min(maxW, startW + dw));
      currentH = Math.max(minHeight, Math.min(maxH, startH + dh));

      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          if (dialogElement) {
            dialogElement.style.width = `${currentW}px`;
            dialogElement.style.height = `${currentH}px`;
          }
          rafId = null;
        });
      }
    }

    function onPointerUp(ev: PointerEvent) {
      handle.releasePointerCapture(ev.pointerId);
      handle.removeEventListener('pointermove', onPointerMove);
      handle.removeEventListener('pointerup', onPointerUp);
      handle.removeEventListener('pointercancel', onPointerUp);

      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }

      if (dialogElement) {
        dialogElement.style.width = `${currentW}px`;
        dialogElement.style.height = `${currentH}px`;
      }

      width = currentW;
      height = currentH;
      isInteracting = false;
    }

    handle.addEventListener('pointermove', onPointerMove);
    handle.addEventListener('pointerup', onPointerUp);
    handle.addEventListener('pointercancel', onPointerUp);
    e.preventDefault();
    e.stopPropagation();
  }

  const dialogStyle = $derived.by(() => {
    const parts: string[] = [];
    if (posX !== null) {
      parts.push(`left: ${posX}px;`);
    }
    if (posY !== null) {
      parts.push(`top: ${posY}px;`);
    }
    if (width !== null) {
      parts.push(`width: ${width}px;`);
    }
    if (height !== null) {
      parts.push(`height: ${height}px;`);
    }
    return parts.join(' ');
  });
</script>

<Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
  <Dialog.Portal>
    {#if modal}
      <Dialog.Overlay />
    {/if}
    <DialogPrimitive.Content
      bind:ref={dialogElement}
      class={ui.compactMode()
        ? `fixed z-50 flex flex-col overflow-hidden rounded-none border bg-background p-2 shadow-2xl ${contentClass}`
        : `fixed z-50 flex flex-col overflow-hidden rounded-xl border bg-background p-4 shadow-2xl ${contentClass}`}
      style={ui.compactMode() ? 'left: 0; top: 0; width: 100vw; height: calc(100dvh - 64px);' : dialogStyle}
    >
      {#if hideHeader}
        <DialogPrimitive.Title class="sr-only">{title}</DialogPrimitive.Title>
        <div class="pointer-events-none absolute right-4 top-2 z-20 flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            class="pointer-events-auto h-7 w-7 text-muted-foreground hover:text-foreground"
            onclick={handleDock}
            title="Dock to sidebar"
            aria-label="Dock to sidebar"
          >
            <PanelLeftClose class="size-4" />
          </Button>
          <DialogPrimitive.Close
            class="pointer-events-auto ring-offset-background focus:ring-ring rounded-xs focus:outline-hidden opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none h-7 w-7 inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
            title="Close"
            aria-label="Close"
          >
            <XIcon class="size-4" />
          </DialogPrimitive.Close>
        </div>
      {:else}
        <div
          class="flex flex-row items-center justify-between space-y-0 pb-2 mb-2 border-b select-none touch-none shrink-0 {draggable ? 'cursor-grab active:cursor-grabbing' : ''}"
          onpointerdown={startDrag}
        >
          <DialogPrimitive.Title class="text-heading text-base font-semibold pointer-events-none select-none">
            {title}
          </DialogPrimitive.Title>
          <div class="flex items-center gap-1" onpointerdown={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              class="h-7 w-7 text-muted-foreground hover:text-foreground"
              onclick={handleDock}
              title="Dock to sidebar"
              aria-label="Dock to sidebar"
            >
              <PanelLeftClose class="size-4" />
            </Button>
            <DialogPrimitive.Close
              class="ring-offset-background focus:ring-ring rounded-xs focus:outline-hidden opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 disabled:pointer-events-none h-7 w-7 inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
              title="Close"
              aria-label="Close"
            >
              <XIcon class="size-4" />
            </DialogPrimitive.Close>
          </div>
        </div>
      {/if}

      <div class="flex-1 min-h-0 w-full flex flex-col overflow-auto {isInteracting ? 'pointer-events-none select-none' : ''}">
        {@render children()}
      </div>

      {#if resizable && !ui.compactMode()}
        <div
          class="absolute bottom-0 right-0 p-1.5 cursor-se-resize select-none touch-none text-muted-foreground/50 hover:text-foreground z-10"
          onpointerdown={startResize}
          role="separator"
          aria-label="Resize window"
          tabindex="-1"
        >
          <svg class="size-3.5" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="13" cy="13" r="1.5" />
            <circle cx="8" cy="13" r="1.5" />
            <circle cx="13" cy="8" r="1.5" />
            <circle cx="3" cy="13" r="1.5" />
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="13" cy="3" r="1.5" />
          </svg>
        </div>
      {/if}
    </DialogPrimitive.Content>
  </Dialog.Portal>
</Dialog.Root>
