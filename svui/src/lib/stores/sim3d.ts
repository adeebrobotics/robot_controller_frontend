import { writable, derived, get } from 'svelte/store';
import { logger } from '$lib/logger';
import { arc1000Model } from '$lib/robo_models/ARC1000/ARC1000_model';
import { motionService } from '$lib/services/motion.service';
import type { RobotPosition, ARC1000Position } from '$lib/robo_models/interfaces/robot_position';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import { robotLoader } from '$lib/services/robot_loader';
import type { RobotModelType } from '$lib/services/robot_loader';

const UPDATE_INTERVAL = 1000; // Update interval in milliseconds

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
  updatePosition(position: any, update3DModel?: boolean): void;
  getCurrentPosition(): any | null;
  startPositionTracking(): void;
  stopPositionTracking(): void;
  isPositionTrackingActive(): boolean;
  
  // Visual update flags for targeted reactivity
  hasVisualUpdates(): boolean;
  clearVisualUpdates(): void;
  
  // Configuration
  setSelectedGroupIndex(index: number): void;
  getSelectedGroupIndex(): number;
  
  // Lifecycle
  reset(): void;
}

/**
 * Internal store state - simplified and focused
 */
interface UnifiedStoreState {
  // Model state
  currentModel: RobotModel | null;
  modelName: string | null;
  
  // Position state - accepts any format, models handle validation
  currentPosition: any | null;
  
  // Configuration state
  selectedGroupIndex: number;
  
  // System state
  isActive: boolean;
  
  // Visual update flag for targeted reactivity
  hasVisualUpdates: boolean;
}

// Default initial state
const initialState: UnifiedStoreState = {
  currentModel: null,
  modelName: null,
  currentPosition: null,
  selectedGroupIndex: 0,
  isActive: false,
  hasVisualUpdates: false
};

// Position tracking interval
let positionTrackingInterval: number | null = null;

// Create the underlying writable store for derived stores
const internalStore = writable<UnifiedStoreState>(initialState);

/**
 * Create the robot store implementation
 */
function createRobotStore(): RobotStore & { subscribe: any } {
  const { subscribe, set, update } = internalStore;
  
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
     * Update the current robot position and mark visuals as needing update
     */
    updatePosition(position: any, update3DModel?: boolean): void {
      update(state => ({
        ...state,
        currentPosition: position,
        hasVisualUpdates: update3DModel ?? true
      }));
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
    
    // ========== Visual Update Flags ==========
    
    /**
     * Check if visuals need updating
     */
    hasVisualUpdates(): boolean {
      const state = get({ subscribe });
      return state.hasVisualUpdates;
    },
    
    /**
     * Clear the visual update flag
     */
    clearVisualUpdates(): void {
      update(state => ({
        ...state,
        hasVisualUpdates: false
      }));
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
