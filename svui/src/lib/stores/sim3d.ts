import { writable, derived, get } from 'svelte/store';
import { logger } from '$lib/utils/logger';
import { arc1000Model } from '$lib/robo_models/ARC1000/ARC1000_model';
import { motionService } from '$lib/services/motion.service';
import type { RobotPosition, ARC1000Position } from '$lib/robo_models/interfaces/robot_position';
import type { RobotModel, RobotPartOrientations } from '$lib/robo_models/interfaces/robot_model';
import type { Orientation } from '$lib/robo_models/interfaces/orientation';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModelType } from '$lib/services/robot_loader';
import { Vector3, Quaternion } from 'three';

const UPDATE_INTERVAL = 1000; // Update interval in milliseconds

/**
 * Transform data for 3D visualization
 */
interface Transform3D {
  position: Vector3;
  rotation: Quaternion;
  scale?: Vector3;
}

/**
 * Pre-calculated part orientations update for data-driven rendering
 */
interface PartOrientationsUpdate {
  parts: RobotPartOrientations;
  timestamp: number;
  modelId: string;
}

/**
 * Robot store state - writable store pattern like server.ts
 */
interface RobotStoreState {
  // Model state
  currentModel: RobotModel | null;
  modelName: string | null;
  
  // Position state - accepts any format, models handle validation
  currentPosition: any | null;
  positionUpdateFlag: number; // Timestamp for reactivity
  
  // Configuration state
  selectedGroupIndex: number;
  
  // System state
  isActive: boolean;
  
  // Pre-calculated part orientations
  lastPartOrientations: RobotPartOrientations | null;
}

/**
 * Robot store interface - extends writable like server.ts
 */
export interface RobotStore {
  subscribe: any;
  set: any;
  update: any;
  
  // Model management
  loadModel(modelName: string): Promise<RobotModel>;
  getCurrentModel(): RobotModel | null;
  getModelName(): string | null;
  
  // Position management
  updatePosition(position: any): void;
  startPositionTracking(): void;
  stopPositionTracking(): void;
  isPositionTrackingActive(): boolean;
  
  // Part orientations
  getPartOrientations(): RobotPartOrientations | null;
  
  // Configuration
  setSelectedGroupIndex(index: number): void;
  getSelectedGroupIndex(): number;
  
  // Lifecycle
  reset(): void;
}

// Default initial state
const initialState: RobotStoreState = {
  currentModel: null,
  modelName: null,
  currentPosition: null,
  positionUpdateFlag: 0,
  selectedGroupIndex: 0,
  isActive: false,
  lastPartOrientations: null
};

// Position tracking interval
let positionTrackingInterval: number | null = null;

// Create the underlying writable store
const robotStoreInternal = writable<RobotStoreState>(initialState);

// Helper function to calculate part orientations
const calculatePartOrientations = () => {
  const state = get(robotStoreInternal);
  if (!state.currentModel || !state.currentPosition) return;
  
  try {
    // Get orientations from model
    const orientations = state.currentModel.getPartOrientations(state.currentPosition);
    
    // Update state with calculated orientations
    robotStoreInternal.update(state => ({
      ...state,
      lastPartOrientations: orientations
    }));

    console.log('Part orientations calculated:', orientations);
  } catch (error) {
    logger.error('Failed to calculate part orientations:', error);
  }
};

/**
 * Create the robot store implementation - pattern like server.ts
 */
function createRobotStore(): RobotStore {
  const { subscribe, set, update } = robotStoreInternal;

  return {
    subscribe,
    set,
    update,
    
    // ========== Model Management ==========
    
    /**
     * Load a robot model
     */
    async loadModel(modelName: string): Promise<RobotModel> {
      try {
        logger.info(`Loading robot model: ${modelName}`);
        
        // Validate model name
        if (!robotLoader.isModelSupported(modelName)) {
          throw new Error(`Unsupported robot model: ${modelName}`);
        }

        // Load the robot model
        const robotModel = await robotLoader.loadModel(modelName as RobotModelType);
        
        // Load 3D assets
        await robotModel.loadAssets();
        
        // Update state
        update(state => ({
          ...state,
          currentModel: robotModel,
          modelName,
          isActive: true
        }));
        
        // ✅ Apply default position immediately for visual display
        const defaultPosition = robotModel.getDefaultPosition();
        robotStore.updatePosition(defaultPosition);
        logger.debug('Applied model default position:', defaultPosition);
        
        logger.info(`Robot model loaded successfully: ${modelName}`);
        return robotModel;
        
      } catch (error) {
        logger.error(`Failed to load robot model ${modelName}:`, error);
        throw error;
      }
    },
    
    /**
     * Get the current robot model
     */
    getCurrentModel(): RobotModel | null {
      const state = get(robotStoreInternal);
      return state.currentModel;
    },
    
    /**
     * Get the current model name
     */
    getModelName(): string | null {
      const state = get(robotStoreInternal);
      return state.modelName;
    },
    
    // ========== Position Management ==========
    
    /**
     * Update the current robot position and calculate part orientations
     */
    updatePosition(position: any): void {
      update(state => ({
        ...state,
        currentPosition: position,
        positionUpdateFlag: Date.now()
      }));
      console.log('updatePosition', position, 'flag:', get(robotStoreInternal).positionUpdateFlag);
      // Calculate part orientations after state update
      calculatePartOrientations();
    },
    
    /**
     * Start position tracking - uses robot model sample position
     */
    startPositionTracking(): void {
      if (positionTrackingInterval) {
        logger.debug('Position tracking already active');
        return;
      }
      
      positionTrackingInterval = setInterval(async () => {
        try {
          const state = get(robotStoreInternal);
          const currentModel = state.currentModel;
          
          if (currentModel) {
            const samplePosition = currentModel.getNextSamplePosition();
            if (samplePosition) {
              robotStore.updatePosition(samplePosition);
            }
          }
        } catch (error) {
          logger.error('Failed to update position:', error);
        }
      }, UPDATE_INTERVAL);
      
      logger.info('Position tracking started');
    },
    
    /**
     * Stop position tracking
     */
    stopPositionTracking(): void {
      if (positionTrackingInterval) {
        clearInterval(positionTrackingInterval);
        positionTrackingInterval = null;
        logger.info('Position tracking stopped');
      }
    },
    
    /**
     * Check if position tracking is active
     */
    isPositionTrackingActive(): boolean {
      return positionTrackingInterval !== null;
    },
    
    // ========== Part Orientations ==========
    
    /**
     * Get pre-calculated part orientations for rendering
     */
    getPartOrientations(): RobotPartOrientations | null {
      const state = get(robotStoreInternal);
      return state.lastPartOrientations;
    },
    
    /**
     * Get the selected group index
     */
    getSelectedGroupIndex(): number {
      const state = get(robotStoreInternal);
      return state.selectedGroupIndex;
    },
    
    // ========== Configuration ==========
    
    /**
     * Set the selected group index
     */
    setSelectedGroupIndex(index: number): void {
      update(state => ({
        ...state,
        selectedGroupIndex: index
      }));
    },
    
    // ========== Lifecycle ==========
    
    /**
     * Reset the entire store
     */
    reset(): void {
      // Stop position tracking
      robotStore.stopPositionTracking();
      
      // Dispose of current model
      const currentModel = robotStore.getCurrentModel();
      if (currentModel) {
        currentModel.dispose();
        currentModel.reset();
      }
      
      // Reset state
      set(initialState);
      
      logger.info('Robot store reset');
    }
  };
}

/**
 * Main robot store instance
 */
export const robotStore = createRobotStore();

// Derived stores for common properties - like server.ts pattern
export const positionUpdateFlag = derived(robotStoreInternal, $store => $store.positionUpdateFlag);
export const currentPosition = derived(robotStoreInternal, $store => $store.currentPosition);
