import { describe, it, expect, beforeEach } from 'vitest';
import { config, stripUIUids } from './config.svelte';
import { controllerStore } from './index.svelte';
import { CfgType, CycleType } from '$lib/types/controller.types';

describe('Phase 2A: Single _uid Architecture & Store Harmonization', () => {
  beforeEach(async () => {
    await config.loadDefaultConfig();
  });

  it('injects _uid into all entity arrays on load and preserves native camera id', () => {
    const current = config.configuration();
    expect(current).toBeDefined();
    
    // Axes
    expect(current?.axes?.length).toBeGreaterThan(0);
    current?.axes?.forEach((axis: any) => {
      expect(axis._uid).toBeDefined();
      expect(typeof axis._uid).toBe('string');
    });

    // Groups
    expect(current?.groups?.length).toBeGreaterThan(0);
    current?.groups?.forEach((group: any) => {
      expect(group._uid).toBeDefined();
      expect(typeof group._uid).toBe('string');
    });

    // Cameras
    current?.cameras?.forEach((cam: any) => {
      expect(cam._uid).toBeDefined();
      expect(cam.id).toBeDefined(); // Native backend camera ID preserved
    });

    // Containers
    current?.containers?.forEach((cont: any) => {
      expect(cont._uid).toBeDefined();
      expect(typeof cont._uid).toBe('string');
    });

    // Conveyors
    current?.conveyors?.forEach((conv: any) => {
      expect(conv._uid).toBeDefined();
      expect(typeof conv._uid).toBe('string');
    });

    // Parts
    current?.parts?.forEach((part: any) => {
      expect(part._uid).toBeDefined();
      expect(typeof part._uid).toBe('string');
    });

    // Cycles
    current?.cycles?.forEach((cycle: any) => {
      expect(cycle._uid).toBeDefined();
      expect(typeof cycle._uid).toBe('string');
    });
  });

  it('appends new components strictly to the end of the array with unique _uid', () => {
    const initialAxesCount = controllerStore.getAxes().length;
    const addResult = controllerStore.addAxis({
      gear_ratio: 2,
      linear: true,
      enco_offst: 100
    });

    expect(addResult.success).toBe(true);
    expect(addResult.newIndex).toBe(initialAxesCount);

    const axes = controllerStore.getAxes();
    expect(axes.length).toBe(initialAxesCount + 1);
    const added = axes[axes.length - 1];
    expect(added._uid).toBeDefined();
    expect(added.gear_ratio).toBe(2);
  });

  it('updates entities by _uid / index without losing _uid', () => {
    const container = controllerStore.getContainers()[0];
    expect(container).toBeDefined();
    const originalUid = container._uid;

    const updateResult = controllerStore.updateContainer({
      ...container,
      width: 999
    });

    expect(updateResult.success).toBe(true);
    const updated = controllerStore.getContainers()[0];
    expect(updated.width).toBe(999);
    expect(updated._uid).toBe(originalUid);
  });

  it('rejects removal of non-last elements matching backend constraints', () => {
    const axes = controllerStore.getAxes();
    expect(axes.length).toBeGreaterThan(1);

    // Attempt to remove index 0 when length > 1
    const check = controllerStore.canRemoveComponent('axes', 0);
    expect(check.allowable).toBe(false);
    expect(check.reason).toContain('Only the last item');

    const removeResult = controllerStore.removeAxis(0);
    expect(removeResult.success).toBe(false);
    expect(removeResult.error).toContain('Only the last item');
  });

  it('blocks removal of the last element if referenced by another entity', () => {
    // Check if the last axis is in group 0
    const axes = controllerStore.getAxes();
    const lastAxisIdx = axes.length - 1;
    const groups = controllerStore.getGroups();
    
    // Ensure group 0 contains the last axis index
    if (!groups[0].axs_idx_vec.includes(lastAxisIdx)) {
      controllerStore.updateGroup({
        ...groups[0],
        axs_idx_vec: [...groups[0].axs_idx_vec, lastAxisIdx]
      });
    }

    // Try removing the last axis
    const check = controllerStore.canRemoveComponent('axes', lastAxisIdx);
    expect(check.allowable).toBe(false);
    expect(check.reason).toContain('assigned to Group');

    const result = controllerStore.removeLastAxis();
    expect(result.success).toBe(false);
  });

  it('successfully removes the last element when unreferenced', () => {
    // Add an isolated container
    const addResult = controllerStore.addContainer({
      width: 120,
      length: 120,
      height: 30,
      cam_idx_vec: []
    });
    expect(addResult.success).toBe(true);

    const containersBefore = controllerStore.getContainers();
    const lastIndex = containersBefore.length - 1;

    // Ensure it is unreferenced
    const check = controllerStore.canRemoveComponent('containers', lastIndex);
    expect(check.allowable).toBe(true);

    const removeResult = controllerStore.removeLastContainer();
    expect(removeResult.success).toBe(true);
    expect(removeResult.removedIndex).toBe(lastIndex);

    const containersAfter = controllerStore.getContainers();
    expect(containersAfter.length).toBe(containersBefore.length - 1);
  });

  it('verifies editing an added entity does not overwrite index 0 and removing preserves index 0', () => {
    // 1. Initial container at index 0
    const initialContainer = controllerStore.getContainers()[0];
    expect(initialContainer).toBeDefined();
    const originalWidth = initialContainer.width;
    const originalUid = initialContainer._uid;

    // 2. Add a second container
    const addResult = controllerStore.addContainer(controllerStore.createNewContainer());
    expect(addResult.success).toBe(true);
    expect(addResult.newIndex).toBe(1);

    const containersAfterAdd = controllerStore.getContainers();
    expect(containersAfterAdd.length).toBe(2);
    expect(containersAfterAdd[1]._uid).toBeDefined();
    expect(containersAfterAdd[1]._uid).not.toBe(originalUid);

    // 3. Edit second container
    const updateResult = controllerStore.updateContainer({
      ...containersAfterAdd[1],
      width: 8888
    });
    expect(updateResult.success).toBe(true);

    // 4. Verify index 0 was NOT overwritten
    const containersAfterUpdate = controllerStore.getContainers();
    expect(containersAfterUpdate[0].width).toBe(originalWidth);
    expect(containersAfterUpdate[0]._uid).toBe(originalUid);
    expect(containersAfterUpdate[1].width).toBe(8888);

    // 5. Remove last container
    const removeResult = controllerStore.removeContainer(1);
    expect(removeResult.success).toBe(true);

    // 6. Verify index 0 remains completely intact
    const remaining = controllerStore.getContainers();
    expect(remaining.length).toBe(1);
    expect(remaining[0].width).toBe(originalWidth);
    expect(remaining[0]._uid).toBe(originalUid);
  });

  it('strips _uid cleanly on export / save to backend', () => {
    const current = config.configuration()!;
    const stripped = stripUIUids(current);

    expect((stripped.containers![0] as any)._uid).toBeUndefined();
    expect((stripped.axes![0] as any)._uid).toBeUndefined();
    expect((stripped.groups![0] as any)._uid).toBeUndefined();
    expect((stripped.cameras![0] as any)._uid).toBeUndefined();
    expect(stripped.cameras![0].id).toBeDefined(); // Preserved native camera ID
  });

  it('verifies createNewCycle uses CycleType enum default', () => {
    const newCycle = controllerStore.createNewCycle();
    expect(newCycle.cycle_type).toBe(CycleType.CNV_TO_CNT);
    expect(newCycle.cycle_type).toBe('CnvToCnt');
  });

  it('verifies CfgType enum members match lowercase section identifiers', () => {
    expect(CfgType.AXIS).toBe('axis');
    expect(CfgType.GROUP).toBe('group');
    expect(CfgType.CAMERA).toBe('camera');
    expect(CfgType.CONVEYOR).toBe('conveyor');
    expect(CfgType.CONTAINER).toBe('container');
    expect(CfgType.PART).toBe('part');
    expect(CfgType.CYCLE).toBe('cycle');
    expect(CfgType.ETHERCAT).toBe('ethercat');
    expect(CfgType.ETHERNET).toBe('ethernet');
  });
});
