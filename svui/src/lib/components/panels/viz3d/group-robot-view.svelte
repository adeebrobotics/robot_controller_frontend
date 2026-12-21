<script lang="ts">
  import { onMount } from 'svelte';
  import type { Group as RobotGroup } from '$lib/types/config.types';
  import { robotLoader } from '$lib/services/robot_loader';
  import { Viz3dRenderer } from '$lib/painters/viz3d_renderer';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { visualizationConfig } from '$lib/config/visualization';
  import { logger } from '$lib/utils/logger';

  let { group, index, count }: { group: RobotGroup; index: number; count: number } = $props();
  let host: HTMLDivElement;
  let error = $state<string | null>(null);
  let renderer: Viz3dRenderer | null = null;
  let model: Awaited<ReturnType<typeof robotLoader.loadModel>> | null = null;
  let pollId: ReturnType<typeof setInterval> | null = null;
  let disposed = false;

  onMount(() => {
    void (async () => {
      try {
        if (!group.model_name) throw new Error('No robot model is configured for this group');
        model = await robotLoader.loadModel(group);
        if (disposed) { robotLoader.releaseModel(model); return; }
        await model.loadAssets();
        if (disposed) { robotLoader.releaseModel(model); return; }

        renderer = new Viz3dRenderer(host, {
          showGrid: false,
          cameraPosition: [0, 0, 2],
          cameraTarget: [0, 0, 0],
          enableInterpolation: visualizationConfig.enableInterpolation
        });
        const robotObject = model.getObject3D();
        robotObject.position.x = (index - (count - 1) / 2) * 1.5;
        renderer.setupRobotVisuals(model);
        renderer.startRendering();

        const refreshPose = () => {
          if (!renderer || !model) return;
          const position = controllerStatus.getPositionData(index) ?? model.getDefaultPosition();
          renderer.updateOrientations(model.getPartOrientations(position));
        };
        refreshPose();
        pollId = setInterval(refreshPose, 100);
      } catch (cause) {
        error = cause instanceof Error ? cause.message : String(cause);
        logger.error(`Unable to render robot group ${index}`, cause);
      }
    })();

    return () => {
      disposed = true;
      if (pollId) clearInterval(pollId);
      renderer?.dispose();
      if (model) robotLoader.releaseModel(model);
    };
  });
</script>

<section class="relative flex min-h-64 flex-col overflow-hidden rounded-lg border bg-background">
  <header class="shrink-0 border-b px-3 py-2 text-sm font-medium">{group.model_name ?? `Robot ${index + 1}`}</header>
  <div bind:this={host} class="min-h-0 flex-1"></div>
  {#if error}<div class="absolute inset-0 flex items-center justify-center bg-background/90 p-4 text-center text-sm text-destructive">{error}</div>{/if}
</section>
