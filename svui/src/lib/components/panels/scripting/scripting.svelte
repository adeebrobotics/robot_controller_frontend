<script lang="ts">
    import PyodideEditorPanel from '$lib/components/panels/pyodide/pyodide-editor-panel.svelte';

    const defaultCode = `import random
from arc import *

config = get_config()
init_controller()

labels       = ["A", "D", "", "", "B"]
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
        group_conv_to_cont_cyc(config, labels[i_idx])

    for i_idx in range(len(labels)):
        cycle_config = config["cycles"][0]
        group_cont_to_conv_idx_drop_rz_cyc(cycle_config, i_idx, 0, 0, random.uniform(-180, 180)) # use a random oreintation for conveyor drop_rz, note this is in the group frame`;

    // Python files to load into Pyodide
    const pythonFiles = [
      { url: '/pymodules/SERVER.py', path: 'SERVER.py' },
      { url: '/pymodules/arc.py', path: 'arc.py' },
    ];
</script>

<svelte:head>
  <title>ARC Script Editor</title>
</svelte:head>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4 w-full">
        <h3 class="text-lg font-medium">ARC Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute Python scripts using Pyodide</p>
    </div>
    <!-- Use the Pyodide Editor Panel Component -->
    <div class="flex-1 min-h-0 w-full">
      <PyodideEditorPanel 
        initialCode={defaultCode}
        files={pythonFiles}
      />
    </div>

</div>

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
