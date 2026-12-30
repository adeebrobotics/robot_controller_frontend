<script lang="ts">
  import { onMount } from 'svelte';
  import type { Group } from '$lib/types/config.types';
  import { robotLoader } from '$lib/services/robot_loader';
  import { Viz3dRenderer } from '$lib/painters/viz3d_renderer';
  import { controllerStatus } from '$lib/stores/controller/runtime/status.svelte';
  import { visualizationConfig } from '$lib/config/visualization';
  import { logger } from '$lib/utils/logger';
  import { getThemeBackgroundColor } from './theme-background';
  import { mode } from 'mode-watcher';
  import { degreesToRadians } from '$lib/robo_models/interfaces/position-units';

  let { groups, conveyors = [], containers = [], cameras = [], workspaceModels = [] }: {
    groups: Group[];
    conveyors?: any[];
    containers?: any[];
    cameras?: any[];
    workspaceModels?: import('$lib/types/config.types').WorkspaceModel[];
  } = $props();
  let host: HTMLDivElement;
  let error = $state<string | null>(null);
  let renderer = $state<Viz3dRenderer | null>(null);
  const models: Awaited<ReturnType<typeof robotLoader.loadModel>>[] = [];
  let pollId: ReturnType<typeof setInterval> | null = null;
  let disposed = false;

  onMount(() => {
    void (async () => {
      try {
        const cameraDistance = Math.max(3, groups.length * 1.35);
        renderer = new Viz3dRenderer(host, { backgroundColor: getThemeBackgroundColor(), showGrid: false, cameraPosition: [0, 0, cameraDistance], cameraTarget: [0, 0, 0], enableInterpolation: visualizationConfig.enableInterpolation, serialDhZUp: groups.some(group => 'SerialDH' in group.group_type) });
        for (const [index, group] of groups.entries()) {
          if (!group.model_name) throw new Error(`Group ${index + 1} has no robot model configured`);
          const model = await robotLoader.loadModel(group);
          models.push(model);
          await model.loadAssets();
          if (disposed) return;
          const configuredPosition: [number, number, number] = [
            (group.pos?.[0] ?? 0) / 1000,
            (group.pos?.[1] ?? 0) / 1000,
            (group.pos?.[2] ?? 0) / 1000
          ];
          model.getObject3D().rotation.set(
            degreesToRadians(group.pos?.[3] ?? 0),
            degreesToRadians(group.pos?.[4] ?? 0),
            degreesToRadians(group.pos?.[5] ?? 0),
            'ZYX'
          );
          if (index === 0) {
            model.getObject3D().position.set(...configuredPosition);
            renderer.setupRobotVisuals(model);
          } else {
            renderer.addRobotVisuals(model, configuredPosition);
          }
        }
        renderer.setupWorkspaceObjects(conveyors, containers, cameras, workspaceModels);
        const refresh = () => {
          if (!renderer) return;
          models.forEach((model, index) => {
            const position = controllerStatus.getPositionData(index) ?? model.getDefaultPosition();
            const orientations = model.getPartOrientations(position);
            if (index === 0) renderer?.updateOrientations(orientations);
            else renderer?.updateAdditionalRobot(index - 1, orientations);
          });
        };

        // The first pose must be applied before rendering starts. Otherwise
        // updateOrientations queues interpolation while the renderer is
        // inactive, leaving the imported part transforms visible until a
        // later telemetry change wakes the loop.
        const enableInterpolation = visualizationConfig.enableInterpolation;
        renderer.setInterpolationEnabled(false);
        refresh();
        renderer.setInterpolationEnabled(enableInterpolation);
        pollId = setInterval(refresh, 100);
        renderer.startRendering();
      } catch (cause) {
        error = cause instanceof Error ? cause.message : String(cause);
        logger.error('Failed to initialize multi-robot scene', cause);
      }
    })();
    return () => {
      disposed = true;
      if (pollId) clearInterval(pollId);
      renderer?.dispose();
      models.forEach(model => robotLoader.releaseModel(model));
    };
  });

  // Workspace objects are independent of the robot models and must be added
  // to the renderer used by the multi-robot scene as well.
  $effect(() => {
    const currentRenderer = renderer;
    if (currentRenderer) {
      currentRenderer.setupWorkspaceObjects(conveyors ?? [], containers ?? [], cameras ?? [], workspaceModels ?? []);
    }
  });

  // Keep the shared renderer behavior in sync with UI settings and theme
  // changes now that it is also the single-robot rendering path.
  $effect(() => {
    const enableInterpolation = visualizationConfig.enableInterpolation;
    const _currentMode = mode.current;
    const currentRenderer = renderer;
    if (currentRenderer) {
      currentRenderer.setInterpolationEnabled(enableInterpolation);
      requestAnimationFrame(() => {
        currentRenderer.updateBackgroundColor(getThemeBackgroundColor());
      });
    }
  });
</script>

<div bind:this={host} class="relative h-full min-h-0 w-full">
  {#if error}<div class="absolute inset-0 z-10 flex items-center justify-center bg-background/90 p-4 text-center text-sm text-destructive">{error}</div>{/if}
</div>
