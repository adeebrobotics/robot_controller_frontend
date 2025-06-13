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
  parts: Record<string, Transform3D>;
  timestamp: number;
  modelId: string;
}

/**
 * Simplified Robot Store Interface
 * Clean separation of model management, position management, and UI orchestration
 */
interface RobotStore {
  // Model management
  loadModel(modelName: string): Promise<RobotModel>;
  getCurrentModel(): RobotModel | null;
  getModelName(): string | null;
  
  // Position management - accepts any position format
  updatePosition(position: any): void;
  getCurrentPosition(): any | null;
  startPositionTracking(): void;
  stopPositionTracking(): void;
  isPositionTrackingActive(): boolean;
  
  // Part orientations (Pattern 1 - Data-Driven)
  getPartOrientations(): PartOrientationsUpdate | null;
  
  // Configuration
  setSelectedGroupIndex(index: number): void;
  getSelectedGroupIndex(): number;
  
  // Lifecycle
  reset(): void;
}

/**
 * Robot store state - data-driven pattern
 */
interface RobotStoreState {
  // Model state
  currentModel: RobotModel | null;
  modelName: string | null;
  
  // Position state - accepts any format, models handle validation
  currentPosition: any | null;
  
  // Configuration state
  selectedGroupIndex: number;
  
  // System state
  isActive: boolean;
  
  // Pre-calculated part orientations (Pattern 1)
  lastPartOrientations: PartOrientationsUpdate | null;
}

// Default initial state
const initialState: RobotStoreState = {
  currentModel: null,
  modelName: null,
  currentPosition: null,
  selectedGroupIndex: 0,
  isActive: false,
  lastPartOrientations: null
};

// Position tracking interval
let positionTrackingInterval: number | null = null;

// Create the underlying writable store for derived stores
const internalStore = writable<RobotStoreState>(initialState);

/**
 * Helper function to convert RobotPartOrientations to Transform3D map
 */
function createTransformMap(orientations: RobotPartOrientations): Record<string, Transform3D> {
  const transformMap: Record<string, Transform3D> = {};
  
  // Convert each part orientation to Transform3D
  Object.entries(orientations.parts).forEach(([partName, orientation]) => {
    if (Array.isArray(orientation)) {
      // Handle array of orientations (e.g., multiple arms)
      orientation.forEach((orient, index) => {
        transformMap[`${partName}${index + 1}`] = {
          position: orient.o.clone(),
          rotation: orient.R.clone()
        };
      });
    } else {
      // Handle single orientation
      transformMap[partName] = {
        position: orientation.o.clone(),
        rotation: orientation.R.clone()
      };
    }
  });
  
  return transformMap;
}

/**
 * Create the robot store implementation
 */
function createRobotStore(): RobotStore & { subscribe: any } {
  const { subscribe, set, update } = internalStore;

  // Helper function to calculate part orientations
  const calculatePartOrientations = () => {
    const state = get({ subscribe });
    if (!state.currentModel || !state.currentPosition) return;
    
    try {
      // Get orientations from model
      const orientations = state.currentModel.getPartOrientations(state.currentPosition);
      
      // Convert to transform data for renderer
      const partOrientationsUpdate: PartOrientationsUpdate = {
        parts: createTransformMap(orientations),
        timestamp: Date.now(),
        modelId: state.currentModel.modelId
      };
      
      // Update state with calculated orientations
      update(state => ({
        ...state,
        lastPartOrientations: partOrientationsUpdate
      }));
      
    } catch (error) {
      logger.error('Failed to calculate part orientations:', error);
    }
  };
  
  const store: RobotStore & { subscribe: any } = {
    subscribe,
    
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
      const state = get({ subscribe });
      return state.currentModel;
    },
    
    /**
     * Get the current model name
     */
    getModelName(): string | null {
      const state = get({ subscribe });
      return state.modelName;
    },
    
    // ========== Position Management ==========
    
    /**
     * Update the current robot position and calculate part orientations
     */
    updatePosition(position: any): void {
      update(state => ({
        ...state,
        currentPosition: position
      }));
      
      // Calculate part orientations after state update
      calculatePartOrientations();
    },
    
    /**
     * Get the current robot position
     */
    getCurrentPosition(): any | null {
      const state = get({ subscribe });
      return state.currentPosition;
    },
    
    /**
     * Start position tracking - directly calls motion service
     */
    startPositionTracking(): void {
      if (positionTrackingInterval) {
        logger.debug('Position tracking already active');
        return;
      }
      
      positionTrackingInterval = setInterval(async () => {
        try {
          const state = get({ subscribe });
          const response = await motionService.groupGetPosition(state.selectedGroupIndex);
          
          if (response.success && response.data) {
            // Pass motion service data directly - no validation here
            // Add timestamp and let model handle format conversion
            const rawPositionData = {
              ...response.data,
              timestamp: Date.now()
            };
            
            store.updatePosition(rawPositionData as any);
          }
        } catch (error) {
          logger.error('Failed to get position from motion service:', error);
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
    
        // ========== Part Orientations (Pattern 1 - Data-Driven) ==========
    
    /**
     * Get pre-calculated part orientations for rendering
     */
    getPartOrientations(): PartOrientationsUpdate | null {
      const state = get({ subscribe });
      return state.lastPartOrientations;
    },
    
    /**
     * Get the selected group index
     */
    getSelectedGroupIndex(): number {
      const state = get({ subscribe });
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
      store.stopPositionTracking();
      
      // Dispose of current model
      const currentModel = store.getCurrentModel();
      if (currentModel) {
        currentModel.dispose();
        currentModel.reset();
      }
      
      // Reset state
      set(initialState);
      
      logger.info('Robot store reset');
    }
  };
  
  return store;
}

/**
 * Main robot store instance
 */
export const robotStore = createRobotStore();
