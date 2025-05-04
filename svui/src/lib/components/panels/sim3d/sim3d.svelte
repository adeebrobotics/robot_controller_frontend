<script lang="ts">
    import { Badge } from "$lib/components/ui/badge/index.js";
    import { onMount, onDestroy } from "svelte";
    import { Sim3DPainter } from "$lib/painters/sim3d_painter";
    import { sim3dStore, isConnected, isSimulationMode } from "$lib/stores/sim3d";

    let container: HTMLDivElement;
    let sim3dPainter: Sim3DPainter | null = null;

    onMount(() => {
        if (container) {
            // Initialize the 3D painter
            sim3dPainter = new Sim3DPainter(container);
            sim3dPainter.init(container);

            // Initialize the store with the ARC1000 model type
            sim3dStore.initializeModel('ARC1000');

            // Connect to the robot controller (simulation mode by default)
            sim3dStore.connect();

            // Set the robot model in the store
            const model = sim3dPainter.roboModel;
            if (model) {
                // Use type assertion to avoid TypeScript error
                // This is a temporary solution until Sim3DPainter is updated to use RobotModel
                sim3dStore.setRobotModel(model as any);
            }
        }
    });

    onDestroy(() => {
        // Clean up resources
        if (sim3dPainter) {
            sim3dPainter.dispose();
        }
        sim3dStore.disconnect();
    });
</script>

<div class="bg-muted/50 relative flex w-full h-full flex-col rounded-xl">
  <Badge variant="outline" class="absolute right-3 top-3">3D Simulation</Badge>
  <div class="flex-1 overflow-hidden">
    <!-- 3D Simulation container -->
    <div bind:this={container} class="w-full h-full">
      <!-- The 3D scene will be rendered here by Three.js -->
    </div>
  </div>
</div>
