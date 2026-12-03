<script lang="ts">
  import { RotateCcw, Save } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import * as Dialog from '$lib/components/ui/dialog';
  import { Button } from '$lib/components/ui/button';
  import { Input } from '$lib/components/ui/input';
  import { Label } from '$lib/components/ui/label';
  import { Switch } from '$lib/components/ui/switch';
  import { DEFAULT_UI_CONFIG } from '$lib/config/ui-config.defaults';
  import type { UiConfig } from '$lib/config/ui-config.types';
  import { setUiConfig, uiConfig, UI_CONFIG_STORAGE_KEY } from '$lib/stores/system/ui-config.svelte';

  const axisColors = [
    { key: 'x', label: 'X axis' },
    { key: 'y', label: 'Y axis' },
    { key: 'z', label: 'Z axis' },
    { key: 'rz', label: 'RZ axis' },
    { key: 'rx', label: 'RX axis' },
    { key: 'ry', label: 'RY axis' }
  ] as const;

  let { open = $bindable(false) }: { open?: boolean } = $props();
  let draft = $state<UiConfig>(cloneConfig(uiConfig.current));
  let axisPaletteText = $state('');
  let saveError = $state('');
  let wasOpen = false;

  function cloneConfig(config: UiConfig): UiConfig {
    return JSON.parse(JSON.stringify(config)) as UiConfig;
  }

  function resetDraft(): void {
    draft = cloneConfig(DEFAULT_UI_CONFIG);
    axisPaletteText = draft.jog.drawing.axisPalette.join(', ');
    saveError = '';
  }

  $effect(() => {
    if (open && !wasOpen) {
      draft = cloneConfig(uiConfig.current);
      axisPaletteText = draft.jog.drawing.axisPalette.join(', ');
      saveError = '';
    }
    wasOpen = open;
  });

  function updateAxisPalette(event: Event): void {
    axisPaletteText = (event.currentTarget as HTMLInputElement).value;
    draft.jog.drawing.axisPalette = axisPaletteText
      .split(',')
      .map((color) => color.trim())
      .filter(Boolean);
  }

  function saveChanges(event: SubmitEvent): void {
    event.preventDefault();
    try {
      const nextConfig = cloneConfig(draft);
      localStorage.setItem(UI_CONFIG_STORAGE_KEY, JSON.stringify(nextConfig));
      setUiConfig(nextConfig);
      saveError = '';
      open = false;
      toast.success('UI settings saved');
    } catch (error) {
      saveError = error instanceof Error ? error.message : 'Could not save UI settings';
    }
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="flex max-h-[90vh] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-4 overflow-hidden p-5 sm:max-w-5xl">
    <Dialog.Header class="shrink-0">
      <Dialog.Title>UI Settings</Dialog.Title>
      <Dialog.Description>
        Configure display, polling, jog, and timeout preferences for this browser.
      </Dialog.Description>
    </Dialog.Header>

    <form onsubmit={saveChanges} class="flex min-h-0 flex-1 flex-col gap-4">
      <div class="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
        <section class="space-y-4 rounded-lg border p-4">
          <div>
            <h3 class="font-semibold">Server</h3>
            <p class="text-sm text-muted-foreground">Defaults used when connecting to the robot backend.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <div class="space-y-2">
              <Label for="ui-server-address">Default address</Label>
              <Input id="ui-server-address" bind:value={draft.server.defaultAddress} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-server-port">Default port</Label>
              <Input id="ui-server-port" bind:value={draft.server.defaultPort} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-connection-interval">Connection check (ms)</Label>
              <Input id="ui-connection-interval" type="number" min="500" step="100" bind:value={draft.server.connectionCheckIntervalMs} required />
            </div>
          </div>
        </section>

        <section class="space-y-4 rounded-lg border p-4">
          <div>
            <h3 class="font-semibold">Polling</h3>
            <p class="text-sm text-muted-foreground">Set telemetry update rates and startup tracking behavior.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div class="space-y-2">
              <Label for="ui-position-poll">Position interval (ms)</Label>
              <Input id="ui-position-poll" type="number" min="50" step="10" bind:value={draft.polling.positionMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-position-dev-poll">Dev/test position interval (ms)</Label>
              <Input id="ui-position-dev-poll" type="number" min="50" step="10" bind:value={draft.polling.positionDevMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-status-poll">Status interval (ms)</Label>
              <Input id="ui-status-poll" type="number" min="500" step="100" bind:value={draft.polling.statusTrackingMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-status-stale">Stale status timeout (ms)</Label>
              <Input id="ui-status-stale" type="number" min="500" step="100" bind:value={draft.polling.statusStaleTimeoutMs} required />
            </div>
          </div>
          <div class="flex items-center justify-between gap-4 rounded-md bg-muted/40 p-3">
            <div class="space-y-1">
              <Label for="ui-initial-tracking">Start position tracking automatically</Label>
              <p class="text-xs text-muted-foreground">Begins position updates after system initialization.</p>
            </div>
            <Switch id="ui-initial-tracking" bind:checked={draft.polling.initialTracking} />
          </div>
        </section>

        <section class="space-y-4 rounded-lg border p-4">
          <div>
            <h3 class="font-semibold">Command timeouts</h3>
            <p class="text-sm text-muted-foreground">Configure request time limits and polling retries.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div class="space-y-2">
              <Label for="ui-default-timeout">Default request timeout (ms)</Label>
              <Input id="ui-default-timeout" type="number" min="500" step="100" bind:value={draft.commandTimeouts.defaultTimeoutMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-ethercat-timeout">EtherCAT read timeout (ms)</Label>
              <Input id="ui-ethercat-timeout" type="number" min="500" step="100" bind:value={draft.commandTimeouts.ethercatReadTimeoutMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-motion-wait">Motion poll interval (ms)</Label>
              <Input id="ui-motion-wait" type="number" min="10" step="10" bind:value={draft.commandTimeouts.motion.waitTimeMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-motion-attempts">Motion max attempts</Label>
              <Input id="ui-motion-attempts" type="number" min="1" step="1" bind:value={draft.commandTimeouts.motion.maxAttempts} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-operational-wait">Operational poll interval (ms)</Label>
              <Input id="ui-operational-wait" type="number" min="10" step="10" bind:value={draft.commandTimeouts.requestOperational.waitTimeMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-operational-attempts">Operational max attempts</Label>
              <Input id="ui-operational-attempts" type="number" min="1" step="1" bind:value={draft.commandTimeouts.requestOperational.maxAttempts} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-calibration-wait">Calibration poll interval (ms)</Label>
              <Input id="ui-calibration-wait" type="number" min="10" step="10" bind:value={draft.commandTimeouts.calibration.waitTimeMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-calibration-attempts">Calibration max attempts</Label>
              <Input id="ui-calibration-attempts" type="number" min="1" step="1" bind:value={draft.commandTimeouts.calibration.maxAttempts} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-coe-value-wait">CoE value poll interval (ms)</Label>
              <Input id="ui-coe-value-wait" type="number" min="10" step="10" bind:value={draft.commandTimeouts.coeValue.waitTimeMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-coe-value-attempts">CoE value max attempts</Label>
              <Input id="ui-coe-value-attempts" type="number" min="1" step="1" bind:value={draft.commandTimeouts.coeValue.maxAttempts} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-coe-meta-wait">CoE metadata poll interval (ms)</Label>
              <Input id="ui-coe-meta-wait" type="number" min="10" step="10" bind:value={draft.commandTimeouts.coeMeta.waitTimeMs} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-coe-meta-attempts">CoE metadata max attempts</Label>
              <Input id="ui-coe-meta-attempts" type="number" min="1" step="1" bind:value={draft.commandTimeouts.coeMeta.maxAttempts} required />
            </div>
          </div>
        </section>

        <section class="space-y-4 rounded-lg border p-4">
          <div>
            <h3 class="font-semibold">Jog</h3>
            <p class="text-sm text-muted-foreground">Set jog defaults, step sizes, and world-axis drawing preferences.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div class="space-y-2">
              <Label for="ui-jog-tab">Default jog tab</Label>
              <select id="ui-jog-tab" bind:value={draft.jog.defaults.activeTab} class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="axis">Axis</option>
                <option value="world">World</option>
              </select>
            </div>
            <div class="space-y-2">
              <Label for="ui-jog-step">Default step size</Label>
              <select id="ui-jog-step" bind:value={draft.jog.defaults.stepSize} class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>
            <div class="space-y-2">
              <Label for="ui-linear-small">Linear small step</Label>
              <Input id="ui-linear-small" type="number" min="0" step="any" bind:value={draft.jog.stepSizes.linear.small} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-linear-medium">Linear medium step</Label>
              <Input id="ui-linear-medium" type="number" min="0" step="any" bind:value={draft.jog.stepSizes.linear.medium} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-linear-large">Linear large step</Label>
              <Input id="ui-linear-large" type="number" min="0" step="any" bind:value={draft.jog.stepSizes.linear.large} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-angular-small">Angular small step</Label>
              <Input id="ui-angular-small" type="number" min="0" step="any" bind:value={draft.jog.stepSizes.angular.small} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-angular-medium">Angular medium step</Label>
              <Input id="ui-angular-medium" type="number" min="0" step="any" bind:value={draft.jog.stepSizes.angular.medium} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-angular-large">Angular large step</Label>
              <Input id="ui-angular-large" type="number" min="0" step="any" bind:value={draft.jog.stepSizes.angular.large} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-canvas-width">Canvas width</Label>
              <Input id="ui-canvas-width" type="number" min="100" step="1" bind:value={draft.jog.drawing.canvasWidth} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-canvas-height">Canvas height</Label>
              <Input id="ui-canvas-height" type="number" min="100" step="1" bind:value={draft.jog.drawing.canvasHeight} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-tilt-angle">Tilt angle</Label>
              <Input id="ui-tilt-angle" type="number" step="any" bind:value={draft.jog.drawing.tiltAngle} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-axis-length">Axis length</Label>
              <Input id="ui-axis-length" type="number" min="10" step="1" bind:value={draft.jog.drawing.axisLength} required />
            </div>
            <div class="space-y-2">
              <Label for="ui-drawing-mode">Drawing mode</Label>
              <select id="ui-drawing-mode" bind:value={draft.jog.drawing.mode} class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="projected3D">Projected 3D</option>
                <option value="tiltedCircle">Tilted circle</option>
              </select>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {#each axisColors as axis (axis.key)}
              <div class="space-y-2">
                <Label for={`ui-color-${axis.key}`}>{axis.label} color</Label>
                <Input id={`ui-color-${axis.key}`} type="color" bind:value={draft.jog.drawing.colors[axis.key]} class="h-9 p-1" />
              </div>
            {/each}
          </div>
          <div class="space-y-2">
            <Label for="ui-axis-palette">Axis palette</Label>
            <Input id="ui-axis-palette" value={axisPaletteText} oninput={updateAxisPalette} />
            <p class="text-xs text-muted-foreground">Comma-separated color names used for additional axes.</p>
          </div>
        </section>

        <section class="space-y-4 rounded-lg border p-4">
          <div>
            <h3 class="font-semibold">Units</h3>
            <p class="text-sm text-muted-foreground">Adjust linear and angular input precision and display formatting.</p>
          </div>
          <div class="grid gap-4 lg:grid-cols-2">
            <div class="space-y-3 rounded-md bg-muted/30 p-3">
              <h4 class="text-sm font-medium">Linear</h4>
              <div class="grid gap-3 sm:grid-cols-3">
                <div class="space-y-2">
                  <Label for="ui-linear-precision">Input step</Label>
                  <Input id="ui-linear-precision" type="number" min="0" step="any" bind:value={draft.units.linear.precision} required />
                </div>
                <div class="space-y-2">
                  <Label for="ui-linear-decimals">Display decimals</Label>
                  <Input id="ui-linear-decimals" type="number" min="0" step="1" bind:value={draft.units.linear.decimals} required />
                </div>
                <div class="space-y-2">
                  <Label for="ui-linear-unit">Unit label</Label>
                  <Input id="ui-linear-unit" bind:value={draft.units.linear.unit} required />
                </div>
              </div>
            </div>
            <div class="space-y-3 rounded-md bg-muted/30 p-3">
              <h4 class="text-sm font-medium">Angular</h4>
              <div class="grid gap-3 sm:grid-cols-3">
                <div class="space-y-2">
                  <Label for="ui-angular-precision">Input step</Label>
                  <Input id="ui-angular-precision" type="number" min="0" step="any" bind:value={draft.units.angular.precision} required />
                </div>
                <div class="space-y-2">
                  <Label for="ui-angular-decimals">Display decimals</Label>
                  <Input id="ui-angular-decimals" type="number" min="0" step="1" bind:value={draft.units.angular.decimals} required />
                </div>
                <div class="space-y-2">
                  <Label for="ui-angular-unit">Unit label</Label>
                  <Input id="ui-angular-unit" bind:value={draft.units.angular.unit} required />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="space-y-4 rounded-lg border p-4">
          <div>
            <h3 class="font-semibold">Visualization</h3>
            <p class="text-sm text-muted-foreground">Choose motion rendering and model asset options.</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="flex items-center justify-between gap-4 rounded-md bg-muted/40 p-3">
              <div class="space-y-1">
                <Label for="ui-interpolation">Enable motion interpolation</Label>
                <p class="text-xs text-muted-foreground">Smoothly animate between telemetry updates.</p>
              </div>
              <Switch id="ui-interpolation" bind:checked={draft.visualization.enableInterpolation} />
            </div>
            <div class="flex items-center justify-between gap-4 rounded-md bg-muted/40 p-3">
              <div class="space-y-1">
                <Label for="ui-draco">Use Draco-compressed models</Label>
                <p class="text-xs text-muted-foreground">Load compressed model variants when available.</p>
              </div>
              <Switch id="ui-draco" bind:checked={draft.visualization.useDraco} />
            </div>
          </div>
        </section>
      </div>

      <footer class="flex shrink-0 flex-col gap-3 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-h-5 text-sm text-destructive" aria-live="polite">{saveError}</div>
        <div class="flex items-center justify-end gap-2">
          <Button type="button" variant="destructive" onclick={resetDraft}>
            <RotateCcw class="mr-2 size-4" />
            Restore defaults
          </Button>
          <Button type="submit">
            <Save class="mr-2 size-4" />
            Save settings
          </Button>
        </div>
      </footer>
    </form>
  </Dialog.Content>
</Dialog.Root>
