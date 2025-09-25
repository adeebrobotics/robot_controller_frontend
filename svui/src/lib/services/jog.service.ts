import { writable, type Writable } from 'svelte/store';
import { logger } from '$lib/utils/logger';
import { motionService } from './motion.service';
import { LINEAR_STEP_SIZES, ANGULAR_STEP_SIZES } from '$lib/components/panels/jog/types/mock-data';
import { controllerStore } from '$lib/stores/controller/index.svelte';

type StepSizeKey = 'small' | 'medium' | 'large' | 'xlarge';

const STEP_SIZES: Record<StepSizeKey, number> = {
  small: 1,    // 1mm/0.1°
  medium: 10,  // 10mm/1°
  large: 100,  // 100mm/10°
  xlarge: 25   // 25mm (unused)
};

import { roboVizStore } from '$lib/stores/roboViz/index.svelte';

export interface JogPosition {
  axis0: number;  // Motor 1 (Delta) angle in degrees
  axis1: number;  // Motor 2 (Delta) angle in degrees
  axis2: number;  // Motor 3 (Delta) angle in degrees
  axis3: number;  // RZ Rotation angle in degrees
  axis4: number;  // Conveyor position in mm
}

export interface JogState {
  position: JogPosition;
  isMoving: boolean;
  lastError: string | null;
}

export class JogService {
  private static instance: JogService;
  private state: Writable<JogState>;
  private groupIndex = 0; // Default group
  private currentStepSize: StepSizeKey = 'medium';
  private stepSizes: Record<StepSizeKey, number> = STEP_SIZES;
  private movementQueue: Array<{ axisName: string, value: number }> = [];
  private isProcessingQueue = false;

  private constructor() {
    this.state = writable<JogState>({
      position: { axis0: 0, axis1: 0, axis2: 0, axis3: 0, axis4: 0 },
      isMoving: false,
      lastError: null
    });

    // Initialize by getting the current position
    this.refreshPosition();
  }

  public static getInstance(): JogService {
    if (!JogService.instance) {
      JogService.instance = new JogService();
    }
    return JogService.instance;
  }

  get store() {
    return { subscribe: this.state.subscribe };
  }

  get stepSize() {
    return this.currentStepSize;
  }

  public async refreshPosition(): Promise<void> {
    try {
      const response = await motionService.groupGetPosition(this.groupIndex);
      if (response.success && response.data) {
        // Use jointAngles for individual axis positions
        const jointAngles = response.data.jointAngles || [];
        
        // Map joint angles to axis positions with missing value handling
        const position = {
          axis0: jointAngles[0] ?? 0,  // Motor 1 (Delta) - default to 0 if missing
          axis1: jointAngles[1] ?? 0,  // Motor 2 (Delta) - default to 0 if missing
          axis2: jointAngles[2] ?? 0,  // Motor 3 (Delta) - default to 0 if missing
          axis3: jointAngles[3] ?? 0,  // RZ Rotation - default to 0 if missing
          axis4: jointAngles[4] ?? 0   // Conveyor - default to 0 if missing
        };
        
        // Check for missing axes and warn
        if (jointAngles.length < 5) {
          console.warn(`Missing axis values: expected 5 axes, got ${jointAngles.length}. Missing axes defaulted to 0.`);
        }
        
        this.state.update(state => ({
          ...state,
          position,
          lastError: null
        }));
      }
    } catch (error) {
      this.state.update(state => ({
        ...state,
        lastError: error instanceof Error ? error.message : String(error)
      }));
    }
  }
  
  public setStepSize(size: StepSizeKey): void {
    this.currentStepSize = size;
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
      // Fallback to default step sizes for backward compatibility
      stepSize = this.stepSizes[this.currentStepSize];
    }
    
    return axisValue * stepSize;
  }

  /**
   * Zero a specific axis
   */
  public async zeroAxis(axisName: string): Promise<void> {
    // Set moving state
    this.state.update(state => ({ ...state, isMoving: true, lastError: null }));
    
    try {
      // Extract axis index from axis name (e.g., 'axis0' -> 0)
      const axisIndex = parseInt(axisName.replace('axis', ''));
      if (isNaN(axisIndex)) {
        throw new Error(`Invalid axis name: ${axisName}`);
      }
      
      // Execute axis zero command
      const response = await motionService.axisZero(axisIndex);
      
      if (!response.success) {
        throw new Error(response.error || 'Unknown error during axis zero');
      }
      
      // Refresh position after zero
      await this.refreshPosition();
    } catch (error) {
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
   * Queue a movement for processing
   * Movements are processed sequentially to ensure the robot has completed
   * one movement before starting the next
   */
  public queueAxisMovement(axisName: string, value: number): void {
    // Replace any existing movement for the same axis in the queue
    const existingIndex = this.movementQueue.findIndex(move => move.axisName === axisName);
    if (existingIndex >= 0) {
      this.movementQueue[existingIndex] = { axisName, value };
    } else {
      this.movementQueue.push({ axisName, value });
    }
    
    // Start processing the queue if it's not already being processed
    if (!this.isProcessingQueue) {
      this.processMovementQueue();
    }
  }
  
  /**
   * Process movements in the queue one at a time
   */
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
  private async moveAxis(axisName: string, value: number): Promise<void> {
    // Set moving state
    this.state.update(state => ({ ...state, isMoving: true, lastError: null }));
    
    try {
      // Extract axis index from axis name (e.g., 'axis0' -> 0)
      const axisIndex = parseInt(axisName.replace('axis', ''));
      if (isNaN(axisIndex)) {
        // Skip unknown axes
        return;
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
      
      // Wait for motion to complete
      await motionService.axisWaitForMotion(axisIndex);
      
      // Refresh position after move
      await this.refreshPosition();
    } catch (error) {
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