<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button } from '$lib/components/ui/button';
  import { Pause, Play, RotateCcw } from '@lucide/svelte';

  let { code }: { code: string } = $props();
  let progress = $state(0);
  let playing = $state(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  type Segment = { from: [number, number, number]; to: [number, number, number]; rapid: boolean; line: number };
  const segments = $derived.by(() => {
    const result: Segment[] = [];
    const position: [number, number, number] = [0, 0, 0];
    let absolute = true;
    for (const [lineIndex, source] of code.split(/\r?\n/).entries()) {
      const line = source.replace(/\([^)]*\)/g, '').split(';')[0];
      const words = [...line.matchAll(/([A-Za-z])\s*([-+]?(?:\d+(?:\.\d*)?|\.\d+))/g)];
      let movement: 0 | 1 | null = null;
      for (const word of words) {
        const letter = word[1].toUpperCase(), value = Number(word[2]);
        if (letter === 'G') {
          if (value === 90) absolute = true;
          else if (value === 91) absolute = false;
          else if (value === 0 || value === 1) movement = value;
        }
      }
      if (movement === null) continue;
      const axes = new Map<string, number>();
      for (const word of words) if ('XYZ'.includes(word[1].toUpperCase())) axes.set(word[1].toUpperCase(), Number(word[2]));
      if (!axes.size) continue;
      const from: [number, number, number] = [...position];
      for (const [axis, value] of axes) {
        const index = axis === 'X' ? 0 : axis === 'Y' ? 1 : 2;
        position[index] = absolute ? value : position[index] + value;
      }
      result.push({ from, to: [...position], rapid: movement === 0, line: lineIndex + 1 });
    }
    return result;
  });

  const plotted = $derived.by(() => {
    const xs = segments.flatMap((item) => [item.from[0], item.to[0]]);
    const ys = segments.flatMap((item) => [item.from[1], item.to[1]]);
    const minX = Math.min(0, ...xs), maxX = Math.max(0, ...xs);
    const minY = Math.min(0, ...ys), maxY = Math.max(0, ...ys);
    const scale = Math.min(430 / Math.max(1, maxX - minX), 225 / Math.max(1, maxY - minY));
    const ox = (520 - (maxX - minX) * scale) / 2, oy = (280 - (maxY - minY) * scale) / 2;
    const point = (p: number[]) => ({ x: ox + (p[0] - minX) * scale, y: 18 + oy + (maxY - p[1]) * scale });
    return segments.map((item) => ({ ...item, a: point(item.from), b: point(item.to) }));
  });

  function stop() {
    playing = false;
    if (timer) clearInterval(timer);
    timer = undefined;
  }
  function reset() { stop(); progress = 0; }
  function toggle() {
    if (playing) { stop(); return; }
    if (!segments.length) return;
    if (progress >= segments.length) progress = 0;
    playing = true;
    timer = setInterval(() => {
      if (progress >= segments.length) stop();
      else progress++;
    }, 400);
  }
  $effect(() => { code; reset(); });
  onDestroy(stop);
</script>

<section class="flex min-h-0 flex-col rounded-md border bg-background p-2" aria-label="G-code simulation preview">
  <header class="flex items-center justify-between pb-1 text-xs">
    <span class="font-medium">XY Toolpath · top view</span>
    <div class="flex gap-1">
      <Button size="icon" variant="ghost" aria-label="Reset simulation" onclick={reset}><RotateCcw class="size-4" /></Button>
      <Button size="icon" variant="ghost" aria-label={playing ? 'Pause simulation' : 'Play simulation'} onclick={toggle} disabled={!segments.length}>
        {#if playing}<Pause class="size-4" />{:else}<Play class="size-4" />{/if}
      </Button>
    </div>
  </header>
  <svg viewBox="0 0 520 320" class="min-h-0 w-full flex-1 rounded bg-slate-950" role="img" aria-label="Animated XY toolpath">
    <defs><pattern id="simulation-grid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M 26 0 L 0 0 0 26" fill="none" stroke="#243044" stroke-width="0.7" /></pattern></defs>
    <rect width="520" height="320" fill="url(#simulation-grid)" />
    <line x1="20" y1="300" x2="500" y2="300" stroke="#64748b" /><line x1="20" y1="20" x2="20" y2="300" stroke="#64748b" />
    <text x="495" y="314" fill="#94a3b8" font-size="10">X</text><text x="8" y="20" fill="#94a3b8" font-size="10">Y</text>
    {#each plotted as segment, index (`${segment.line}-${index}`)}
      <line x1={segment.a.x} y1={segment.a.y} x2={segment.b.x} y2={segment.b.y} stroke={index < progress ? (segment.rapid ? '#f59e0b' : '#22c55e') : '#64748b'} stroke-width="2.5" stroke-dasharray={segment.rapid ? '5 4' : undefined} opacity={index < progress ? 1 : 0.45} />
    {/each}
    {#if progress > 0 && plotted[progress - 1]}<circle cx={plotted[progress - 1].b.x} cy={plotted[progress - 1].b.y} r="5" fill="#38bdf8" stroke="white" stroke-width="2" />
    {:else if plotted.length}<circle cx={plotted[0].a.x} cy={plotted[0].a.y} r="5" fill="#38bdf8" stroke="white" stroke-width="2" />{/if}
  </svg>
  <footer class="flex justify-between pt-1 text-[11px] text-muted-foreground"><span><b class="text-green-500">━</b> G1 feed <b class="ml-2 text-amber-500">┄</b> G0 rapid</span><span>{progress}/{segments.length} moves</span></footer>
</section>
