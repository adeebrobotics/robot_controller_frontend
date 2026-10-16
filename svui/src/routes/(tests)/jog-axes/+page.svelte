<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';
  import {
    AxesManager,
    createWorldJogAxes,
    DrawingUtils,
    type WorldType,
    type MarkerClickEvent
  } from '$lib/painters/axes';

  // Canvas dimensions
  const canvasWidth = 460;
  const canvasHeight = 460;

  type LayoutPreset = 'onAxis' | 'interAxis' | 'delta' | 'legacy2D';

  // Current active preset & projection mode
  let activePreset = $state<LayoutPreset>('interAxis');
  let selectedWorldType = $state<WorldType>('XYZRxyz');
  let projectionMode = $state<'projected3D' | 'tiltedCircle'>('projected3D');
  let isZUp = $state<boolean>(true);

  // General layout params
  let tiltAngle = $state(15);
  let axisLength = $state(175);

  // 3D Parameters: RZ (XY plane, normal Z)
  let rzOffsetZ = $state(-30);
  let rzRadius = $state(85);
  let rzStartAngle = $state(0);
  let rzEndAngle = $state(90);

  // 3D Parameters: RX (YZ plane, normal X)
  let rxOffsetX = $state(-30);
  let rxRadius = $state(85);
  let rxStartAngle = $state(0);
  let rxEndAngle = $state(90);

  // 3D Parameters: RY (ZX plane, normal Y)
  let ryOffsetY = $state(-30);
  let ryRadius = $state(85);
  let ryStartAngle = $state(0);
  let ryEndAngle = $state(90);

  // Legacy 2D Ellipse parameters (for comparison)
  let legacyRzOffsetY = $state(110);
  let legacyRzRadius = $state(70);
  let legacyRxOffsetX = $state(-60);
  let legacyRxOffsetY = $state(65);
  let legacyRxRadius = $state(52);
  let legacyRxRot = $state(15);
  let legacyRyOffsetX = $state(60);
  let legacyRyOffsetY = $state(65);
  let legacyRyRadius = $state(52);
  let legacyRyRot = $state(-15);

  // Click event log
  interface ClickLogEntry {
    id: number;
    axisName: string;
    direction: string;
    stepValue: number;
    time: string;
  }
  let clickLogs = $state<ClickLogEntry[]>([]);

  let canvas: HTMLCanvasElement;
  let axesManager: AxesManager | null = null;

  function handleMarkerClick(event: MarkerClickEvent) {
    clickLogs = [
      {
        id: Date.now(),
        axisName: event.axisName.toUpperCase(),
        direction: event.direction,
        stepValue: event.stepValue,
        time: new Date().toLocaleTimeString()
      },
      ...clickLogs.slice(0, 19)
    ];
  }

  function applyPreset(preset: LayoutPreset) {
    activePreset = preset;
    if (preset === 'onAxis') {
      selectedWorldType = 'XYZRxyz';
      projectionMode = 'projected3D';
      isZUp = true;
      tiltAngle = 15;
      axisLength = 175;
      rzOffsetZ = 90;
      rzRadius = 55;
      rzStartAngle = -23;
      rzEndAngle = 113;

      rxOffsetX = -90;
      rxRadius = 55;
      rxStartAngle = -115;
      rxEndAngle = 35;

      ryOffsetY = -90;
      ryRadius = 55;
      ryStartAngle = 225;
      ryEndAngle = 45;
    } else if (preset === 'interAxis') {
      selectedWorldType = 'XYZRxyz';
      projectionMode = 'projected3D';
      isZUp = true;
      tiltAngle = 15;
      axisLength = 175;
      rzOffsetZ = -30;
      rzRadius = 85;
      rzStartAngle = 0;
      rzEndAngle = 90;

      rxOffsetX = -30;
      rxRadius = 85;
      rxStartAngle = 0;
      rxEndAngle = 90;

      ryOffsetY = -30;
      ryRadius = 85;
      ryStartAngle = 0;
      ryEndAngle = 90;
    } else if (preset === 'delta') {
      selectedWorldType = 'XYZRz';
      projectionMode = 'projected3D';
      isZUp = false;
      tiltAngle = 15;
      axisLength = 175;
      rzOffsetZ = 100;
      rzRadius = 75;
      rzStartAngle = -23;
      rzEndAngle = 113;
    } else if (preset === 'legacy2D') {
      selectedWorldType = 'XYZRxyz';
      projectionMode = 'tiltedCircle';
      isZUp = true;
      tiltAngle = 15;
      axisLength = 175;
      legacyRzOffsetY = 110;
      legacyRzRadius = 70;
      legacyRxOffsetX = -60;
      legacyRxOffsetY = 65;
      legacyRxRadius = 52;
      legacyRxRot = 15;
      legacyRyOffsetX = 60;
      legacyRyOffsetY = 65;
      legacyRyRadius = 52;
      legacyRyRot = -15;
    }
  }

  function rebuildAxes() {
    if (!canvas) return;

    if (axesManager) {
      axesManager.dispose();
    }

    axesManager = new AxesManager(canvas);

    const centerX = canvasWidth / 2;
    const centerY = canvasHeight / 2;

    if (projectionMode === 'tiltedCircle') {
      // Legacy 2D mode
      const axes = createWorldJogAxes(
        selectedWorldType,
        {
          canvasWidth,
          canvasHeight,
          tiltAngle,
          axisLength,
          isZUp,
          mode: 'tiltedCircle',
          rz: {
            type: 'tiltedCircle',
            center: [centerX, centerY + legacyRzOffsetY],
            radius: legacyRzRadius,
            tiltAngle: 120,
            startAngle: 0,
            endAngle: 180,
            rotation: 0
          },
          rx: {
            type: 'tiltedCircle',
            center: [centerX + legacyRxOffsetX, centerY + legacyRxOffsetY],
            radius: legacyRxRadius,
            tiltAngle: 120,
            startAngle: 0,
            endAngle: 180,
            rotation: legacyRxRot
          },
          ry: {
            type: 'tiltedCircle',
            center: [centerX + legacyRyOffsetX, centerY + legacyRyOffsetY],
            radius: legacyRyRadius,
            tiltAngle: 120,
            startAngle: 0,
            endAngle: 180,
            rotation: legacyRyRot
          }
        },
        handleMarkerClick
      );
      axes.forEach(ax => axesManager!.addAxis(ax));
    } else {
      // True 3D Axonometric Projection mode
      const axes = createWorldJogAxes(
        selectedWorldType,
        {
          canvasWidth,
          canvasHeight,
          tiltAngle,
          axisLength,
          isZUp,
          mode: 'projected3D',
          rz: {
            type: 'projected3DArc',
            center3D: [0, 0, rzOffsetZ],
            normalAxis: 'z',
            radius: rzRadius,
            startAngle: rzStartAngle,
            endAngle: rzEndAngle,
            tiltAngle,
            canvasCenter: [centerX, centerY],
            isZUp
          },
          rx: {
            type: 'projected3DArc',
            center3D: [rxOffsetX, 0, 0],
            normalAxis: 'x',
            radius: rxRadius,
            startAngle: rxStartAngle,
            endAngle: rxEndAngle,
            tiltAngle,
            canvasCenter: [centerX, centerY],
            isZUp
          },
          ry: {
            type: 'projected3DArc',
            center3D: [0, ryOffsetY, 0],
            normalAxis: 'y',
            radius: ryRadius,
            startAngle: ryStartAngle,
            endAngle: ryEndAngle,
            tiltAngle,
            canvasCenter: [centerX, centerY],
            isZUp
          }
        },
        handleMarkerClick
      );
      axes.forEach(ax => axesManager!.addAxis(ax));
    }

    axesManager.initialize();
  }

  $effect(() => {
    // Re-run whenever reactive tuning state changes
    const _k = selectedWorldType;
    const _p = projectionMode;
    const _zup = isZUp;
    const _t = tiltAngle;
    const _l = axisLength;
    const _rz = [rzOffsetZ, rzRadius, rzStartAngle, rzEndAngle];
    const _rx = [rxOffsetX, rxRadius, rxStartAngle, rxEndAngle];
    const _ry = [ryOffsetY, ryRadius, ryStartAngle, ryEndAngle];
    const _leg = [legacyRzOffsetY, legacyRzRadius, legacyRxOffsetX, legacyRxOffsetY, legacyRxRadius, legacyRxRot, legacyRyOffsetX, legacyRyOffsetY, legacyRyRadius, legacyRyRot];

    if (canvas) {
      rebuildAxes();
    }
  });

  onMount(() => {
    rebuildAxes();
  });

  onDestroy(() => {
    if (axesManager) {
      axesManager.dispose();
      axesManager = null;
    }
  });
</script>

<div class="min-h-screen bg-background p-6">
  <div class="max-w-6xl mx-auto space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between border-b pb-4">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-3xl font-bold tracking-tight">World Jog Axis Visualizer</h1>
          <Badge variant={projectionMode === 'projected3D' ? 'default' : 'secondary'}>
            {projectionMode === 'projected3D' ? 'True 3D Axonometric' : 'Legacy 2D Ellipse'}
          </Badge>
          <Badge variant="outline">{selectedWorldType}</Badge>
        </div>
        <p class="text-sm text-muted-foreground mt-1">
          Visual test harness and parameter tuner for true 3D-projected rotational axes (RX, RY, RZ).
        </p>
      </div>

      <div class="flex items-center gap-2">
        <a href="/tests" class="text-sm text-muted-foreground hover:text-foreground mr-4">
          ← Back to Tests
        </a>
      </div>
    </div>

    <!-- Presets Selector Bar -->
    <div class="flex flex-wrap items-center gap-2 p-3 bg-muted/30 border rounded-xl">
      <span class="text-xs font-semibold uppercase tracking-wider text-muted-foreground mr-2">Presets:</span>
      <Button
        variant={activePreset === 'onAxis' ? 'default' : 'outline'}
        size="sm"
        onclick={() => applyPreset('onAxis')}
      >
        On-Axis Rings (SerialDH)
      </Button>
      <Button
        variant={activePreset === 'interAxis' ? 'default' : 'outline'}
        size="sm"
        onclick={() => applyPreset('interAxis')}
      >
        Inter-Axis Corners (SerialDH)
      </Button>
      <Button
        variant={activePreset === 'delta' ? 'default' : 'outline'}
        size="sm"
        onclick={() => applyPreset('delta')}
      >
        Delta (4-DOF)
      </Button>
      <Button
        variant={activePreset === 'legacy2D' ? 'destructive' : 'outline'}
        size="sm"
        onclick={() => applyPreset('legacy2D')}
      >
        Legacy 2D Ellipses (Compare)
      </Button>

      <div class="h-4 w-px bg-border mx-1"></div>

      <Button
        variant={isZUp ? 'secondary' : 'outline'}
        size="sm"
        onclick={() => { isZUp = !isZUp; }}
        class="gap-1.5"
      >
        <span class="text-xs font-semibold">Orientation:</span>
        <Badge variant={isZUp ? 'default' : 'secondary'} class="text-[10px] px-1.5 py-0">
          {isZUp ? 'Z-Up (SerialDH)' : 'Z-Down (Delta)'}
        </Badge>
      </Button>
    </div>

    <!-- Main Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Canvas Column (6 cols) -->
      <div class="lg:col-span-6 flex flex-col items-center justify-center p-6 border rounded-xl bg-card shadow-sm">
        <canvas
          bind:this={canvas}
          width={canvasWidth}
          height={canvasHeight}
          class="border border-border rounded-lg bg-background shadow-inner"
        ></canvas>

        <div class="mt-4 text-xs text-muted-foreground text-center space-y-1">
          <div><strong class="text-foreground">Click arrow tips (+/-)</strong> to verify marker hit-testing & click logging.</div>
          <div><strong class="text-foreground">Hover over tips</strong> to verify glow highlighting. Dashed = negative, Solid = positive.</div>
        </div>

        <!-- 3D Projection Math Summary -->
        <div class="mt-4 w-full p-3 bg-muted/40 rounded-lg text-[11px] font-mono space-y-1 border">
          <div class="text-muted-foreground font-semibold text-xs">Projection Model (Axonometric):</div>
          <div>Canvas Tilt α = {tiltAngle}° | cos(α) = {(Math.cos(tiltAngle * Math.PI / 180)).toFixed(3)}, sin(α) = {(Math.sin(tiltAngle * Math.PI / 180)).toFixed(3)}</div>
          <div class="text-red-500">+X Screen Direction: [cos α, sin α] = [{(Math.cos(tiltAngle * Math.PI / 180)).toFixed(3)}, {(Math.sin(tiltAngle * Math.PI / 180)).toFixed(3)}]</div>
          <div class="text-green-600">+Y Screen Direction: [-cos α, sin α] = [{(-Math.cos(tiltAngle * Math.PI / 180)).toFixed(3)}, {(Math.sin(tiltAngle * Math.PI / 180)).toFixed(3)}]</div>
          <div class="text-blue-500">+Z Screen Direction: {isZUp ? '[0, -1] (Straight Up)' : '[0, 1] (Straight Down)'}</div>
        </div>
      </div>

      <!-- Controls & Click Log Column (6 cols) -->
      <div class="lg:col-span-6 space-y-4">
        <!-- Live Tuning Controls Panel -->
        <div class="border rounded-xl p-4 bg-card shadow-sm space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-semibold text-sm">Geometry & Layout Tuning</h2>
            <Button variant="ghost" size="sm" onclick={() => applyPreset(activePreset)} class="text-xs h-7">
              Reset Preset
            </Button>
          </div>

          <!-- Global Settings -->
          <div class="grid grid-cols-2 gap-4 text-xs">
            <div>
              <label class="block font-medium mb-1">
                Canvas Tilt α: {tiltAngle}°
                <input type="range" min="5" max="45" bind:value={tiltAngle} class="w-full mt-1" />
              </label>
            </div>
            <div>
              <label class="block font-medium mb-1">
                Linear Axis Length: {axisLength}px
                <input type="range" min="100" max="220" bind:value={axisLength} class="w-full mt-1" />
              </label>
            </div>
          </div>

          {#if projectionMode === 'projected3D'}
            <!-- True 3D Controls -->
            <div class="border-t pt-3 space-y-4">
              <!-- RZ Arc -->
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-medium text-xs text-purple-500">RZ Arc (Purple) - Normal Z, XY Plane</span>
                  <span class="text-[10px] text-muted-foreground font-mono">[{rzStartAngle}°, {rzEndAngle}°]</span>
                </div>
                <div class="grid grid-cols-4 gap-2 text-xs">
                  <div>
                    <label class="block text-muted-foreground mb-1 text-[11px]">
                      Z Offset: {rzOffsetZ}
                      <input type="range" min="-160" max="160" bind:value={rzOffsetZ} class="w-full mt-1" />
                    </label>
                  </div>
                  <div>
                    <label class="block text-muted-foreground mb-1 text-[11px]">
                      Radius: {rzRadius}
                      <input type="range" min="25" max="110" bind:value={rzRadius} class="w-full mt-1" />
                    </label>
                  </div>
                  <div>
                    <label class="block text-muted-foreground mb-1 text-[11px]">
                      Start: {rzStartAngle}°
                      <input type="range" min="-180" max="180" bind:value={rzStartAngle} class="w-full mt-1" />
                    </label>
                  </div>
                  <div>
                    <label class="block text-muted-foreground mb-1 text-[11px]">
                      End: {rzEndAngle}°
                      <input type="range" min="-90" max="270" bind:value={rzEndAngle} class="w-full mt-1" />
                    </label>
                  </div>
                </div>
              </div>

              {#if selectedWorldType === 'XYZRxyz'}
                <!-- RX Arc -->
                <div class="space-y-2 border-t pt-2">
                  <div class="flex items-center justify-between">
                    <span class="font-medium text-xs text-rose-500">RX Arc (Rose) - Normal X, YZ Plane</span>
                    <span class="text-[10px] text-muted-foreground font-mono">[{rxStartAngle}°, {rxEndAngle}°]</span>
                  </div>
                  <div class="grid grid-cols-4 gap-2 text-xs">
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        X Offset: {rxOffsetX}
                        <input type="range" min="-160" max="160" bind:value={rxOffsetX} class="w-full mt-1" />
                      </label>
                    </div>
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        Radius: {rxRadius}
                        <input type="range" min="25" max="110" bind:value={rxRadius} class="w-full mt-1" />
                      </label>
                    </div>
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        Start: {rxStartAngle}°
                        <input type="range" min="-180" max="180" bind:value={rxStartAngle} class="w-full mt-1" />
                      </label>
                    </div>
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        End: {rxEndAngle}°
                        <input type="range" min="-90" max="270" bind:value={rxEndAngle} class="w-full mt-1" />
                      </label>
                    </div>
                  </div>
                </div>

                <!-- RY Arc -->
                <div class="space-y-2 border-t pt-2">
                  <div class="flex items-center justify-between">
                    <span class="font-medium text-xs text-teal-500">RY Arc (Teal) - Normal Y, ZX Plane</span>
                    <span class="text-[10px] text-muted-foreground font-mono">[{ryStartAngle}°, {ryEndAngle}°]</span>
                  </div>
                  <div class="grid grid-cols-4 gap-2 text-xs">
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        Y Offset: {ryOffsetY}
                        <input type="range" min="-160" max="160" bind:value={ryOffsetY} class="w-full mt-1" />
                      </label>
                    </div>
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        Radius: {ryRadius}
                        <input type="range" min="25" max="110" bind:value={ryRadius} class="w-full mt-1" />
                      </label>
                    </div>
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        Start: {ryStartAngle}°
                        <input type="range" min="-180" max="360" bind:value={ryStartAngle} class="w-full mt-1" />
                      </label>
                    </div>
                    <div>
                      <label class="block text-muted-foreground mb-1 text-[11px]">
                        End: {ryEndAngle}°
                        <input type="range" min="-90" max="270" bind:value={ryEndAngle} class="w-full mt-1" />
                      </label>
                    </div>
                  </div>
                </div>
              {/if}
            </div>
          {:else}
            <!-- Legacy 2D Controls -->
            <div class="border-t pt-3 space-y-3">
              <div class="text-xs text-amber-500 font-medium">Legacy 2D Approximation Parameters</div>
              <div class="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label class="block text-muted-foreground mb-1">
                    RZ Y-Offset: {legacyRzOffsetY}
                    <input type="range" min="60" max="150" bind:value={legacyRzOffsetY} class="w-full mt-1" />
                  </label>
                </div>
                <div>
                  <label class="block text-muted-foreground mb-1">
                    RX X-Offset: {legacyRxOffsetX}
                    <input type="range" min="-120" max="0" bind:value={legacyRxOffsetX} class="w-full mt-1" />
                  </label>
                </div>
                <div>
                  <label class="block text-muted-foreground mb-1">
                    RY X-Offset: {legacyRyOffsetX}
                    <input type="range" min="0" max="120" bind:value={legacyRyOffsetX} class="w-full mt-1" />
                  </label>
                </div>
              </div>
            </div>
          {/if}
        </div>

        <!-- Arrow Tip Click Event Log Feed -->
        <div class="border rounded-xl p-4 bg-card shadow-sm">
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-2">
              <h2 class="font-semibold text-sm">Arrow Tip Click Events</h2>
              <Badge variant="outline" class="text-[10px]">{clickLogs.length} events</Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              onclick={() => { clickLogs = []; }}
              class="text-xs h-7"
            >
              Clear Log
            </Button>
          </div>

          {#if clickLogs.length === 0}
            <div class="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-lg">
              No clicks recorded yet. Click on any arrow tip on the canvas to test.
            </div>
          {:else}
            <div class="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {#each clickLogs as log (log.id)}
                <div class="flex items-center justify-between p-2 rounded bg-muted/40 text-xs font-mono">
                  <div class="flex items-center gap-2">
                    <Badge variant={log.direction === 'positive' ? 'default' : 'secondary'} class="text-[10px] px-1.5 py-0">
                      {log.direction}
                    </Badge>
                    <span class="font-semibold">{log.axisName}</span>
                    <span class="text-muted-foreground">({log.stepValue > 0 ? `+${log.stepValue}` : log.stepValue})</span>
                  </div>
                  <span class="text-muted-foreground text-[10px]">{log.time}</span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>

