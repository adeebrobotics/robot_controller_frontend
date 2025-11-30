<script lang="ts">
    import PyScriptEditor from '$lib/components/panels/pyscript/pyscript-editor.svelte';
    import { logger } from '$lib/utils/logger';
</script>

<svelte:head>
  <title>ARC Script Editor</title>
  <!-- Plugin MUST load before PyScript -->
  <script type="module" src="/pyscript/pyscript-plugin.js"></script>
  <link rel="stylesheet" href="https://pyscript.net/releases/2025.11.2/core.css">
  <!-- This script tag bootstraps PyScript -->
  <script type="module" src="https://pyscript.net/releases/2025.11.2/core.js"></script>
  <!-- Add our custom styles -->
  <link rel="stylesheet" href="/pyscript/styles.css">
</svelte:head>

<div class="bg-muted/50 relative w-full flex h-full flex-col rounded-xl p-4">
    <div class="mb-4 w-full">
        <h3 class="text-lg font-medium">ARC Script Editor</h3>
        <p class="text-sm text-muted-foreground">Write and execute robot control scripts</p>
    </div>
    
    <!-- PyScript initialization scripts -->
    <script type="mpy" src="/pyscript/script_events.py" env="arc_env" id="control-script"></script>
    <script type="mpy-editor" config="/pyscript/pyscript.toml" env="arc_env" src="/pyscript/init.py" setup id="init-script"></script>

    <!-- Use the PyScript Editor Component -->
    <div class="flex-1 min-h-0 w-full">
      <PyScriptEditor 
        scriptSrc="/pyscript/init.py"
        configPath="/pyscript/pyscript.toml"
        editorId="arc-editor"
        scriptId="arc-client-script"
        envName="arc_env"
      />
    </div>

    <!-- The actual mpy-editor script tag for the user's code -->
    <script type="mpy-editor" env="arc_env" target="arc-editor" id="arc-client-script" name="arc-editor-worker">
      import random
      import time
      from init import check_running, custom_print
      from arc_web import *

      async def main():
          await init_controller()

          labels       = ["A", "", "E", "E", "B"]
          conv_axs_idx = 4
          prcn         = 100    # group vel, acc, jrk, as % of max val
          cnv_spd      = 30     # [mm/s] conveyor speed

          # set move profile speeds
          resp = await group_set_spd_prcn(prcn)
          resp = await axis_set_spd_prcn(prcn, conv_axs_idx)

          # servo on
          resp = await group_servo_on()
          resp = await axis_servo_on(conv_axs_idx)

          # start conveyor motion
          resp = await axis_move_vel(cnv_spd, conv_axs_idx) # [mm/s] bec axis configured as linear axis
          resp = await conv_set_spd(cnv_spd)                # [mm/s]

          # start from home pos
          resp = await group_move_home()
          resp = await group_motion_done_wait()

          async def run_cycle():
              pos_response = await group_get_curr_pos()
              for i_idx in range(len(labels)):
                  resp = await group_conv_to_cont_cyc(labels[i_idx])
              for i_idx in range(len(labels)):
                  resp = await group_cont_to_conv_idx_drop_rz_cyc(i_idx, 0, 0, random.uniform(-180, 180)) # use a random oreintation for conveyor drop_rz, note this is in the group frame

          while 1:
              await run_cycle()
              if not check_running():
                  break
              time.sleep(1)

      try:
          await main()
      except Exception as e:
          custom_print("ERROR: Error running script:", str(e))

      
      print("Script execution completed")
      signal_script_completion()
    </script>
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
