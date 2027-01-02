<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { motionService } from '$lib/services/motion.service';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { config } from '$lib/stores/controller/config.svelte';
  import { FileUp, Play, Save, Waypoints } from '@lucide/svelte';
  import GCodeSimulation from './gcode-simulation.svelte';
  import { onMount } from 'svelte';
  import { SHORTCUT_ACTION_EVENT, type ShortcutActionDetail } from '$lib/services/shortcut.service';

  let code = $state('G90\n; Absolute moves in millimeters\nG1 X100 Y0 Z50 F200');
  let fileName = $state('untitled.gcode');
  let isRunning = $state(false);
  let output = $state('');
  let showSimulation = $state(false);
  let fileInput: HTMLInputElement;

  const groupIndex = $derived(controllerStatus.selectedGroupIndex());
  const group = $derived(config.configuration()?.groups?.[groupIndex]);

  async function uploadFile(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      code = await file.text();
      fileName = file.name;
      output = `Loaded ${file.name}`;
    } catch (error) {
      output = `Unable to open file: ${error instanceof Error ? error.message : String(error)}`;
    }
    (event.currentTarget as HTMLInputElement).value = '';
  }

  function saveFile() {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName.toLowerCase().endsWith('.gcode') ? fileName : `${fileName}.gcode`;
    link.click();
    URL.revokeObjectURL(url);
    output = `Saved ${link.download}`;
  }

  onMount(() => {
    const handleShortcut = (event: Event) => {
      const detail = (event as CustomEvent<ShortcutActionDetail>).detail;
      if (detail.action === 'save' && detail.editor === 'gcode') saveFile();
    };
    window.addEventListener(SHORTCUT_ACTION_EVENT, handleShortcut);
    return () => window.removeEventListener(SHORTCUT_ACTION_EVENT, handleShortcut);
  });

  function parseLine(line: string, lineNumber: number) {
    const uncommented = line.replace(/\([^)]*\)/g, '').split(';')[0].trim();
    if (!uncommented) return null;
    const words = [...uncommented.matchAll(/([A-Za-z])\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))/g)]
      .map((match) => [match[1].toUpperCase(), Number(match[2])] as const);
    if (!words.length) throw new Error(`Line ${lineNumber}: could not parse G-code.`);

    let motion: number | null = null;
    const axes = new Map<string, number>();
    let hasFeedRate = false;
    for (const [letter, value] of words) {
      if (letter === 'G') {
        if (value === 90 || value === 91) motion = value;
        else if (value !== 0 && value !== 1) throw new Error(`Line ${lineNumber}: G${value} is not supported (only G0, G1, G90, and G91).`);
      } else if ('XYZABC'.includes(letter)) axes.set(letter, value);
      else if (letter === 'F') hasFeedRate = true;
      else if (letter !== 'N') throw new Error(`Line ${lineNumber}: ${letter} words are not supported.`);
    }
    return { motion, axes, hasFeedRate };
  }

  async function runGCode() {
    if (isRunning) return;
    isRunning = true;
    output = 'Starting G-code…';
    let absolute = true;
    let completed = 0;
    const coordinateIndices: Record<string, number> = { X: 0, Y: 1, Z: 2, A: 3, B: 4, C: 5 };
    const positionSize = Math.max(3, group?.pos?.length ?? 6);

    try {
      const lines = code.split(/\r?\n/);
      for (let index = 0; index < lines.length; index++) {
        const parsed = parseLine(lines[index], index + 1);
        if (!parsed) continue;
        if (parsed.motion === 90) { absolute = true; continue; }
        if (parsed.motion === 91) { absolute = false; continue; }
        if (parsed.motion === 0 && parsed.axes.size) throw new Error(`Line ${index + 1}: G0 rapid moves can be simulated but cannot be run yet.`);
        if (!parsed.axes.size) {
          if (parsed.hasFeedRate) output = `Line ${index + 1}: F feed rate is not supported yet; controller speed was unchanged.`;
          continue;
        }
        if (parsed.hasFeedRate) output = `Line ${index + 1}: F feed rate is not supported yet; controller speed was unchanged.`;
        const position = Array(positionSize).fill(0);
        for (const [axis, value] of parsed.axes) {
          const axisIndex = coordinateIndices[axis];
          if (axisIndex >= positionSize) throw new Error(`Line ${index + 1}: ${axis} is not available for the selected group.`);
          position[axisIndex] = value;
        }
        const response = absolute
          ? await motionService.groupMoveToPosition(groupIndex, position, 'World', 0)
          : await motionService.groupMoveRelative(groupIndex, position, 'World', 0);
        if (!response.success) throw new Error(`Line ${index + 1}: ${response.error || 'controller rejected the move'}`);
        completed++;
        output = `Running… ${completed} move${completed === 1 ? '' : 's'} completed`;
      }
      output = `Finished. ${completed} move${completed === 1 ? '' : 's'} completed.${code.includes('F') ? ' F words were ignored (feed-rate API unavailable).' : ''}`;
    } catch (error) {
      output = `Stopped: ${error instanceof Error ? error.message : String(error)}`;
    } finally {
      isRunning = false;
    }
  }
</script>

<div class="flex h-full min-h-0 flex-col gap-3 rounded-lg border bg-card p-3">
  <div class="flex flex-wrap items-center gap-2">
    <p class="mr-auto text-sm text-muted-foreground">Edit, upload, or save a G-code file.</p>
      <Input class="min-w-48 flex-1" bind:value={fileName} aria-label="G-code filename" />
      <input bind:this={fileInput} class="hidden" type="file" accept=".gcode,.nc,.tap,.txt" onchange={uploadFile} />
      <Button variant="outline" onclick={() => fileInput?.click()}><FileUp class="size-4" /> Upload</Button>
      <Button variant="outline" onclick={saveFile}><Save class="size-4" /> Save file</Button>
      <Button variant={showSimulation ? 'secondary' : 'outline'} onclick={() => showSimulation = !showSimulation}><Waypoints class="size-4" /> {showSimulation ? 'Hide simulation' : 'Simulate'}</Button>
      <Button onclick={runGCode} disabled={isRunning || !code.trim()}><Play class="size-4" /> {isRunning ? 'Running…' : 'Run'}</Button>
  </div>
  <div class="grid min-h-0 flex-1 gap-3" class:grid-cols-2={showSimulation}>
    <textarea bind:value={code} spellcheck="false" aria-label="G-code source" class="min-h-0 h-full w-full resize-none rounded-md border bg-background p-3 font-mono text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"></textarea>
    {#if showSimulation}<GCodeSimulation {code} />{/if}
  </div>
  <p class="text-xs text-muted-foreground">Simulation previews the XY path only. G0/G1, G90/G91 and XYZ/ABC are recognized. F feed rate is not applied because the controller API is not available yet.</p>
  <div class="max-h-20 overflow-auto rounded-md bg-muted/40 px-3 py-2 font-mono text-xs" aria-live="polite">{output || 'Ready.'}</div>
</div>
