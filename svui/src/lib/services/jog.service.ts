import { writable, type Writable } from 'svelte/store';
import { logger } from '$lib/utils/logger';
import { motionService } from './motion.service';

type StepSizeKey = 'small' | 'medium' | 'large' | 'xlarge';

const STEP_SIZES: Record<StepSizeKey, number> = {
  small: 1,    // 1mm/0.1°
  medium: 10,  // 10mm/1°
  large: 100,  // 100mm/10°
  xlarge: 25   // 25mm (unused)
};

// Separate step sizes for linear and angular axes
const LINEAR_STEP_SIZES: Record<StepSizeKey, number> = {
  small: 1,    // 1mm
  medium: 10,  // 10mm
  large: 100,  // 100mm
  xlarge: 25   // 25mm (unused)
};

const ANGULAR_STEP_SIZES: Record<StepSizeKey, number> = {
  small: 0.1,  // 0.1°
  medium: 1,   // 1°
  large: 10,   // 10°
  xlarge: 25   // 25° (unused)
};

import { roboVizStore } from '$lib/stores/roboViz/index.svelte';

export interface JogPosition {
  x: number;
  y: number;
  z: number;
  rz: number;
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
      position: { x: 0, y: 0, z: 0, rz: 0 },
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
        // Get the current robot model to extract coordinates
        const currentModel = roboVizStore.currentModel();
        
        if (currentModel) {
          // Let the model extract coordinates from worldPos
          const coordinates = currentModel.getCoordinates(response.data);
          
          this.state.update(state => ({
            ...state,
            position: {
              x: coordinates.x,
              y: coordinates.y,
              z: coordinates.z,
              rz: coordinates.rz || 0
            },
            lastError: null
          }));
        }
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
  
  public getStepValue(axisValue: number, axisName?: string): number {
    // Calculate step value based on the current step size setting
    // and the normalized axis value (-1 to 1)
    let stepSize: number;
    
    if (axisName) {
      // Determine if this is an angular axis (rz)
      const isAngular = axisName === 'rz';
      const stepSizes = isAngular ? ANGULAR_STEP_SIZES : LINEAR_STEP_SIZES;
      stepSize = stepSizes[this.currentStepSize];
    } else {
      // Fallback to default step sizes for backward compatibility
      stepSize = this.stepSizes[this.currentStepSize];
    }
    
    return axisValue * stepSize;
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
   * Execute a single axis movement
   */
  private async moveAxis(axisName: string, value: number): Promise<void> {
    // Set moving state
    this.state.update(state => ({ ...state, isMoving: true, lastError: null }));
    
    try {
      // Calculate the movement step
      const step = this.getStepValue(value, axisName);
      
      // Create the relative movement array (initially zeros)
      const relativeMove = [0, 0, 0, 0, 0, 0]; // 6 DOF
      
      // Set the appropriate axis value
      switch (axisName) {
        case 'x':
          relativeMove[0] = step;
          break;
        case 'y':
          relativeMove[1] = step;
          break;
        case 'z':
          relativeMove[2] = step;
          break;
        case 'rz':
          relativeMove[5] = step; // Assuming rz is at index 5
          break;
        default:
          // Skip unknown axes
          return;
      }
      
      // Execute the move
      const response = await motionService.groupMoveRelative(
        this.groupIndex,
        relativeMove,
        'World', // Use world coordinate system (capitalized)
        100 // Precision value (may need adjustment)
      );
      
      if (!response.success) {
        throw new Error(response.error || 'Unknown error during movement');
      }
      
      // Wait for motion to complete
      await motionService.groupWaitForMotion(this.groupIndex);
      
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