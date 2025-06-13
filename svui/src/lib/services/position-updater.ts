import { get } from 'svelte/store';
import { isSimulation, isConnected, serverStore } from '$lib/stores/server';
import { robotStore } from '$lib/stores/sim3d';
import { motionService } from '$lib/services/motion.service';
import { logger } from '$lib/utils/logger';
import type { RobotModel } from '$lib/robo_models/interfaces/robot_model';
import type { RobotPosition } from '$lib/robo_models/interfaces/robot_position';

/**
 * Position Updater Module
 * 
 * This module provides a simplified way to update robot position data.
 * It works with any robot model that implements the RobotModel interface.
 */

/**
 * Configuration options for the position updater
 */
interface PositionUpdaterConfig {
  /** Update interval in milliseconds */
  updateInterval: number;
  
  /** Enable/disable automatic position updates */
  autoUpdate: boolean;
  
  /** Group index for robot controller communication */
  groupIndex: number;
  
  /** Enable simulation mode (generates mock data instead of fetching from controller) */
  simulationMode: boolean;
}

/**
 * Default configuration values
 */
const DEFAULT_CONFIG: PositionUpdaterConfig = {
  updateInterval: 1000, // 1 second
  autoUpdate: true,
  groupIndex: 0,
  simulationMode: false
};

/**
 * Simplified position updater that works with any robot model
 */
export class PositionUpdater {
  private robotModel: RobotModel;
  private config: PositionUpdaterConfig;
  private updateTimer: number | null = null;
  private isRunning = false;

  constructor(robotModel: RobotModel, config?: Partial<PositionUpdaterConfig>) {
    this.robotModel = robotModel;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Start the position updater
   */
  start(): void {
    if (this.isRunning) {
      logger.warn('Position updater is already running');
      return;
    }

    this.isRunning = true;
    
    if (this.config.autoUpdate) {
      this.startPeriodicUpdates();
    }
    
    logger.info(`Position updater started for ${this.robotModel.constructor.name}`, {
      updateInterval: this.config.updateInterval,
      groupIndex: this.config.groupIndex,
      simulationMode: this.config.simulationMode
    });
  }

  /**
   * Stop the position updater
   */
  stop(): void {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    
    if (this.updateTimer !== null) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
    
    logger.info(`Position updater stopped for ${this.robotModel.constructor.name}`);
  }

  /**
   * Check if the updater is currently active
   */
  isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<PositionUpdaterConfig>): void {
    const oldConfig = { ...this.config };
    this.config = { ...this.config, ...newConfig };
    
    // Restart periodic updates if interval changed and updater is running
    if (this.isRunning && oldConfig.updateInterval !== this.config.updateInterval) {
      this.stopPeriodicUpdates();
      if (this.config.autoUpdate) {
        this.startPeriodicUpdates();
      }
    }
    
    logger.debug('Position updater configuration updated', { oldConfig, newConfig: this.config });
  }

  /**
   * Get current configuration
   */
  getConfig(): PositionUpdaterConfig {
    return { ...this.config };
  }

  /**
   * Manually trigger a single position update
   */
  async updateNow(): Promise<void> {
    try {
      let positionData;
      
      if (this.config.simulationMode) {
        positionData = await this.getSimulationPosition();
      } else {
        positionData = await this.fetchRealPosition();
      }
      
      if (positionData) {
        robotStore.updatePosition(positionData);
        logger.debug('Position updated successfully', positionData);
      }
    } catch (error) {
      logger.error('Failed to update position:', error);
    }
  }

  /**
   * Get the current position from the robot store
   */
  getCurrentPosition(): RobotPosition | null {
    return robotStore.getCurrentPosition();
  }

  /**
   * Get the robot model instance
   */
  getRobotModel(): RobotModel {
    return this.robotModel;
  }

  // Private methods

  /**
   * Start periodic position updates
   */
  private startPeriodicUpdates(): void {
    if (this.updateTimer !== null) {
      clearInterval(this.updateTimer);
    }
    
    this.updateTimer = setInterval(() => {
      this.updateNow().catch(error => {
        logger.error('Error in periodic position update:', error);
      });
    }, this.config.updateInterval);
  }

  /**
   * Stop periodic position updates
   */
  private stopPeriodicUpdates(): void {
    if (this.updateTimer !== null) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
  }

  /**
   * Fetch position data from the real robot controller
   */
  private async fetchRealPosition(): Promise<RobotPosition | null> {
    try {
      const response = await motionService.groupGetPosition(this.config.groupIndex);
      
      if (!response.success || !response.data) {
        logger.warn('Failed to fetch position from controller:', response.error);
        return null;
      }

      // Convert controller data to standardized position format
      const position: RobotPosition = {
        worldPos: this.extractWorldPosition(response.data),
        jointAngles: this.extractJointAngles(response.data),
        timestamp: Date.now()
      };

      return position;
    } catch (error) {
      logger.error('Error fetching position from controller:', error);
      return null;
    }
  }

  /**
   * Generate simulation position data
   */
  private async getSimulationPosition(): Promise<RobotPosition | null> {
    try {
      // Try to get simulation data from the robot model first
      const simulationData = this.robotModel.getNextSamplePosition();
      
      if (simulationData) {
        const position: RobotPosition = {
          worldPos: simulationData.worldPos || [0, 0, 0],
          jointAngles: simulationData.jointAngles || [0, 0, 0],
          timestamp: simulationData.timestamp || Date.now()
        };
        
        return position;
      }
      
      // Fallback: generate basic simulation data
      return this.generateBasicSimulationData();
    } catch (error) {
      logger.error('Error generating simulation position:', error);
      return null;
    }
  }

  /**
   * Generate basic simulation data when robot model doesn't provide simulation data
   */
  private generateBasicSimulationData(): RobotPosition {
    const time = Date.now() / 1000;
    
    return {
      worldPos: [
        Math.sin(time * 0.5) * 0.1, // x
        Math.cos(time * 0.3) * 0.1, // y  
        Math.sin(time * 0.2) * 0.05 + 0.5 // z
      ],
      jointAngles: [
        Math.sin(time * 0.4) * 10, // joint 1
        Math.cos(time * 0.6) * 10, // joint 2  
        Math.sin(time * 0.8) * 10  // joint 3
      ],
      timestamp: Date.now()
    };
  }

  /**
   * Extract world position from controller response data
   */
  private extractWorldPosition(data: any): [number, number, number] {
    // Try different possible data formats
    if (Array.isArray(data.worldPos) && data.worldPos.length >= 3) {
      return [data.worldPos[0], data.worldPos[1], data.worldPos[2]];
    }
    
    if (data.position) {
      return [
        data.position.x || 0,
        data.position.y || 0,
        data.position.z || 0
      ];
    }
    
    return [
      data.x || 0,
      data.y || 0,
      data.z || 0
    ];
  }

  /**
   * Extract joint angles from controller response data
   */
  private extractJointAngles(data: any): number[] {
    if (Array.isArray(data.jointAngles)) {
      return [...data.jointAngles];
    }
    
    if (Array.isArray(data.axisAngles)) {
      return [...data.axisAngles];
    }
    
    // Default to empty array - robot model should handle this
    return [];
  }
}

/**
 * Factory function to create a position updater for a robot model
 */
export function createPositionUpdater(robotModel: RobotModel): PositionUpdater {
  return new PositionUpdater(robotModel);
} 