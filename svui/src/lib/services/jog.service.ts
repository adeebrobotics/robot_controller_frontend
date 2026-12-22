import { writable, type Writable } from 'svelte/store';
import { logger } from '$lib/utils/logger';
import { motionService } from './motion.service';
import { LINEAR_STEP_SIZES, ANGULAR_STEP_SIZES } from '$lib/config/jog-config';
import { controllerStore } from '$lib/stores/controller/index.svelte';
import { syslog } from './syslog.service';

type StepSizeKey = 'small' | 'medium' | 'large';

import { roboVizStore } from '$lib/stores/roboViz/index.svelte';

export interface JogPosition {
  [key: string]: number;
}

export interface JogState {
  position: JogPosition;
  isMoving: boolean;
  lastError: string | null;
}

export type AxisName = string;

/**
 * Resolves an axis name or number to a 0-based axis index.
 * Handles "axis0" -> 0, "axis5" -> 5, "6" -> 6, 6 -> 6.
 */
export function parseAxisIndex(axis: AxisName | number): number {
  if (typeof axis === 'number') {
    return Number.isInteger(axis) && axis >= 0 ? axis : -1;
  }
  if (typeof axis === 'string') {
    const match = axis.match(/^axis(\d+)$/i) || axis.match(/^(\d+)$/);
    if (match) {
      return parseInt(match[1], 10);
    }
  }
  return -1;
}

export const AXIS_INDEX_MAP: Record<string, number> = new Proxy(
  { axis0: 0, axis1: 1, axis2: 2, axis3: 3, axis4: 4 } as Record<string, number>,
  {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      const parsed = parseAxisIndex(prop);
      return parsed >= 0 ? parsed : undefined;
    }
  }
);

export class JogService {
  private static instance: JogService;
  private state: Writable<JogState>;
  private groupIndex = 0; // Default group
  private currentStepSize: StepSizeKey = 'medium';
  private movementQueue: Array<{ axisName: AxisName, value: number }> = [];
  private isProcessingQueue = false;

  private constructor() {
    this.state = writable<JogState>({
      position: {},
      isMoving: false,
      lastError: null
    });

    // Do not call the controller API from the constructor: this singleton is
    // created during app module loading, before initServer() runs. Position
    // data is supplied by controller status tracking after connection.
  }

  public static getInstance(): JogService {
    if (!JogService.instance) {
      JogService.instance = new JogService();
    }
    return JogService.instance;
  }

   get store () {
    return { subscribe: this.state.subscribe };
   }

   get stepSize() {
    return this.currentStepSize;
  }

  public setStepSize(stepSize: StepSizeKey): void {
    this.currentStepSize = stepSize;
  }

  public async refreshPosition(): Promise<void> {
    try {
      const response = await motionService.groupGetPosition(this.groupIndex);
      if (response.success && response.data) {
        // Use jointAngles for individual axis positions
        const jointAngles = response.data.jointAngles || [];

        // Map joint angles to axis positions dynamically
        const position: Record<string, number> = {};
        jointAngles.forEach((angle, idx) => {
          position[`axis${idx}`] = angle ?? 0;
        });

        this.state.update(state => ({
          ...state,
          position,
          lastError: null
        }));
      } else if (!response.success) {
        syslog.log('error', `Failed to refresh jog position: ${response.error || 'controller rejected the request'}`, 'ui');
      }
    } catch (error) {
      syslog.log('error', `Failed to refresh jog position: ${error instanceof Error ? error.message : String(error)}`, 'ui');
      this.state.update(state => ({
        ...state,
        lastError: error instanceof Error ? error.message : String(error)
      }));
    }
  }

  public getStepValue(axisValue: number, isLinear?: boolean): number {
    // Calculate step value based on the current step size setting
    // and the normalized axis value (-1 to 1)
    let stepSize: number;

    if (isLinear !== undefined) {
      // Use appropriate step sizes based on axis type
      const stepSizes = isLinear ? LINEAR_STEP_SIZES : ANGULAR_STEP_SIZES;
      stepSize = stepSizes[this.currentStepSize];
    } else {
      // Fallback to linear step sizes if axis type is unknown
      stepSize = LINEAR_STEP_SIZES[this.currentStepSize];
    }

    return axisValue * stepSize;
  }

  /**
   * Zero a specific axis
   */
  public async zeroAxis(axisName: AxisName | number): Promise<void> {
    // Set moving state
    this.state.update(state => ({ ...state, isMoving: true, lastError: null }));

    try {
      const axisIndex = parseAxisIndex(axisName);
      if (axisIndex < 0) {
        throw new Error(`Invalid axis identifier for zero: ${String(axisName)}`);
      }

      // Execute axis zero command
      const response = await motionService.axisZero(axisIndex);

      if (!response.success) {
        throw new Error(response.error || 'Unknown error during axis zero');
      }

      // Refresh position after zero
      await this.refreshPosition();
    } catch (error) {
      syslog.log('error', `Failed to zero axis ${String(axisName)}: ${error instanceof Error ? error.message : String(error)}`, 'ui');
      this.state.update(state => ({
        ...state,
        lastError: error instanceof Error ? error.message : String(error)
      }));
    } finally {
      // Reset moving state
      this.state.update(state => ({ ...state, isMoving: false }));
    }
  }

  /**
   * Queue movements in click order. Each command is sent after the controller
   * accepts the previous command, without waiting for the physical motion to
   * finish, so the controller can use its own motion queue.
   */
  public queueAxisMovement(axisName: AxisName | number, value: number): void {
    const key = String(axisName);
    // Preserve every click as its own movement. Coalescing by axis can replace
    // the in-flight queue head and cause subsequent clicks to be discarded.
    this.movementQueue.push({ axisName: key, value });

    // Start processing the queue if it's not already being processed
    if (!this.isProcessingQueue) {
      this.processMovementQueue();
    }
  }

  /** Send queued commands in order while allowing the controller to queue motion. */
  private async processMovementQueue(): Promise<void> {
    if (this.isProcessingQueue || this.movementQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;

    try {
      while (this.movementQueue.length > 0) {
        const { axisName, value } = this.movementQueue[0];
        await this.moveAxis(axisName, value);

        // Remove the processed movement
        this.movementQueue.shift();
      }
    } finally {
      this.isProcessingQueue = false;
    }
  }

  /**
   * Execute a single axis movement using individual axis APIs
   */
  private async moveAxis(axisName: AxisName | number, value: number): Promise<void> {
    // Set moving state
    this.state.update(state => ({ ...state, isMoving: true, lastError: null }));

    try {
      const axisIndex = parseAxisIndex(axisName);
      if (axisIndex < 0) {
        throw new Error(`Invalid axis identifier for move: ${String(axisName)}`);
      }

      // Get axis configuration to determine if it's linear
      const axes = controllerStore.getAxes();
      const axis = axes[axisIndex];
      const isLinear = axis?.linear || false;

      // Calculate the movement step based on axis type
      const step = this.getStepValue(value, isLinear);

      // Execute individual axis movement
      const response = await motionService.axisMoveRelative(
        axisIndex,
        step,
        100 // Precision value (may need adjustment)
      );

      if (!response.success) {
        throw new Error(response.error || 'Unknown error during movement');
      }

      // Do not wait for physical completion here. The controller queues axis
      // moves, and waiting for motion-done after every command would serialize
      // rapid jog clicks behind the full duration of each movement.
    } catch (error) {
      syslog.log('error', `Failed to jog ${String(axisName)} by ${value}: ${error instanceof Error ? error.message : String(error)}`, 'ui');
      this.state.update(state => ({
        ...state,
        lastError: error instanceof Error ? error.message : String(error)
      }));

      // Clear the queue on error
      this.movementQueue = [];
    } finally {
      // Reset moving state
      this.state.update(state => ({ ...state, isMoving: false }));
    }
  }
}

// Export a singleton instance
export const jogService = JogService.getInstance();
