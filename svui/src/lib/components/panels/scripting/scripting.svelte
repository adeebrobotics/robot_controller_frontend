<script lang="ts">
    import PyodideEditorPanel from '$lib/components/panels/pyodide/pyodide-editor-panel.svelte';
    import GCodeEditorDialog from './gcode-editor-dialog.svelte';
    import { Tabs, TabsContent, TabsList, TabsTrigger } from '$lib/components/ui/tabs';
    import { getServerInstance } from '$lib/services/api-runtime';
    import { connection } from '$lib/stores/system/connection.svelte';
    import { setShortcutEditor } from '$lib/services/shortcut.service';

    interface Props { onEditorChange?: (title: string) => void; compactHeader?: boolean }
    let { onEditorChange, compactHeader = false }: Props = $props();
    let activeEditor = $state('arc');

    function handleEditorChange(value: string) {
      activeEditor = value;
      setShortcutEditor(value === 'gcode' ? 'gcode' : 'arc');
      onEditorChange?.(value === 'gcode' ? 'G-code Editor' : 'ARC Script Editor');
    }

    $effect(() => {
      setShortcutEditor(activeEditor === 'gcode' ? 'gcode' : 'arc');
    });

    const defaultCode = `import random
from arc import *

init_controller()

labels       = ["A", "D", "E", "E", "B"]
conv_axs_idx = 4
prcn         = 50    # group vel, acc, jrk, as % of max val
cnv_spd      = 0     # [mm/s] conveyor speed

# set move profile speeds
group_set_spd_prcn(prcn)
axis_set_spd_prcn(prcn, conv_axs_idx)

# servo on
group_servo_on()
axis_servo_on(conv_axs_idx)

# start conveyor motion
axis_move_vel(cnv_spd, conv_axs_idx) # [mm/s] bec axis configured as linear axis
conv_set_spd(cnv_spd)                # [mm/s]

# start from home pos
group_move_home()
group_motion_done_wait()

while 1:
    for i_idx in range(len(labels)):
        group_conv_to_cont_cyc(labels[i_idx])

    for i_idx in range(len(labels)):
        group_cont_to_conv_idx_drop_rz_cyc(i_idx, 0, 0, random.uniform(-180, 180)) # use a random oreintation for conveyor drop_rz, note this is in the group frame`;

    let pythonFiles = $state<Array<{ path: string; content: string }>>([]);
    let scriptLoadError = $state<string | null>(null);
    let initializationStarted = false;

    $effect(() => {
      if (connection.isConnected() && !initializationStarted) {
        initializationStarted = true;
        void initializeScriptingPanel();
      }
    });

    async function initializeScriptingPanel() {
      try {
        const response = await getServerInstance().scripts.read('arc.py');
        if (!response.success) throw new Error(response.error.message);
        pythonFiles = [{ path: 'arc.py', content: response.data }];
      } catch (error) {
        scriptLoadError = error instanceof Error ? error.message : String(error);
      }
    }
</script>

<svelte:head>
  <title>ARC Script Editor</title>
</svelte:head>

<Tabs value={activeEditor} onValueChange={handleEditorChange} class="h-full min-h-0 w-full gap-1">
  <TabsList class="grid h-8 w-full shrink-0 grid-cols-2 rounded-none border-b bg-transparent p-0 {compactHeader ? 'pr-16' : ''}">
    <TabsTrigger value="arc">ARC Script Editor</TabsTrigger>
    <TabsTrigger value="gcode">G-code Editor</TabsTrigger>
  </TabsList>
  <TabsContent value="arc" class="mt-0 min-h-0 flex-1">
    {#if pythonFiles.length}
      <PyodideEditorPanel initialCode={defaultCode} files={pythonFiles} />
    {:else if scriptLoadError}
      <div class="flex h-full items-center justify-center text-sm text-destructive">Unable to load shared ARC Python client: {scriptLoadError}</div>
    {:else}
      <div class="flex h-full items-center justify-center text-sm text-muted-foreground">Waiting for controller connection to load shared ARC Python client…</div>
    {/if}
  </TabsContent>
  <TabsContent value="gcode" class="mt-0 min-h-0 flex-1">
    <GCodeEditorDialog />
  </TabsContent>
</Tabs>

<style>
  /* Ensure proper layout */
  div :global(.card) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  
  div :global(.card-content) {
    flex: 1;
    min-height: 0;
  }
</style>
