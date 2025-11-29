import { BaseService, type ServiceResponse } from './base.service';
import { logger } from '$lib/utils/logger';
import type { IMotionService } from './motion.interface';
import type { RobotPosition, RobotModel } from '$lib/robo_models/interfaces/robot_model';

/**
 * SimulationService provides a simulated implementation of the IMotionService interface.
 * It simulates robot motion operations (currently unused, kept for future testing).
 */
export class SimulationService extends BaseService implements IMotionService {
    private static instances: Map<string, SimulationService> = new Map();
    
    // Simulated state
    private servoState: Map<number, boolean> = new Map(); // Axis/Group servo state
    private positions: Map<number, number> = new Map(); // Axis positions
    private groupPositions: Map<number, RobotPosition> = new Map();
    private alarms: Map<number, number[]> = new Map(); // Axis/Group alarms
    
    private constructor(private robotModel: RobotModel) {
        super();
        logger.info('SimulationService initialized with robot model:', robotModel.modelId);
    }
    
    public static getInstance(robotModel: RobotModel): SimulationService {
        const modelId = robotModel.modelId;
        if (!SimulationService.instances.has(modelId)) {
            SimulationService.instances.set(modelId, new SimulationService(robotModel));
        }
        return SimulationService.instances.get(modelId)!;
    }
    
    // Helper methods for simulation
    private getSimulatedDelay(): number {
        // Return a random delay between 100-300ms to simulate network/processing time
        return Math.floor(Math.random() * 200) + 100;
    }
    
    private async simulateDelay(): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, this.getSimulatedDelay()));
    }
    
    // IMotionService implementation - Axis methods
    
    public async axisServo(axisIndex: number, on: boolean): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        this.servoState.set(axisIndex, on);
        logger.debug(`[SIM] Axis ${axisIndex} servo ${on ? 'enabled' : 'disabled'}`);
        return { success: true };
    }
    
    public async axisMoveToPosition(axisIndex: number, position: number, precision: number): Promise<ServiceResponse<void>> {
        throw new Error('axisMoveToPosition not implemented in SimulationService');
        
        await this.simulateDelay();
        this.positions.set(axisIndex, position);
        logger.debug(`[SIM] Axis ${axisIndex} moved to position ${position} with precision ${precision}`);
        return { success: true };
    }
    
    public async axisMoveWithVelocity(axisIndex: number, velocity: number, precision: number): Promise<ServiceResponse<void>> {
        throw new Error('axisMoveWithVelocity not implemented in SimulationService');
        
        await this.simulateDelay();
        // In simulation, just update position by a small amount based on velocity direction
        const currentPos = this.positions.get(axisIndex) || 0;
        const newPos = currentPos + (velocity > 0 ? 1 : -1) * Math.abs(velocity) * 0.1;
        this.positions.set(axisIndex, newPos);
        logger.debug(`[SIM] Axis ${axisIndex} moved with velocity ${velocity} to ${newPos}`);
        return { success: true };
    }
    
    public async axisMoveRelative(axisIndex: number, distance: number, precision: number): Promise<ServiceResponse<void>> {
        throw new Error('axisMoveRelative not implemented in SimulationService');
        
        await this.simulateDelay();
        const currentPos = this.positions.get(axisIndex) || 0;
        const newPos = currentPos + distance;
        this.positions.set(axisIndex, newPos);
        logger.debug(`[SIM] Axis ${axisIndex} moved relatively by ${distance} to ${newPos}`);
        return { success: true };
    }
    
    public async axisWaitForMotion(axisIndex: number): Promise<ServiceResponse<void>> {
        // Simulate a longer delay for motion completion
        await new Promise(resolve => setTimeout(resolve, 500));
        logger.debug(`[SIM] Axis ${axisIndex} motion complete`);
        return { success: true };
    }
    
    public async axisQuickStop(axisIndex: number): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        logger.debug(`[SIM] Axis ${axisIndex} quick stopped`);
        return { success: true };
    }
    
    public async axisClearAlarms(axisIndex: number): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        this.alarms.set(axisIndex, []);
        logger.debug(`[SIM] Axis ${axisIndex} alarms cleared`);
        return { success: true };
    }
    
    public async axisGetAlarms(axisIndex: number): Promise<ServiceResponse<number[]>> {
        await this.simulateDelay();
        const alarms = this.alarms.get(axisIndex) || [];
        logger.debug(`[SIM] Axis ${axisIndex} alarms: ${alarms}`);
        return { success: true, data: alarms };
    }
    
    public async axisZero(axisIndex: number): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        this.positions.set(axisIndex, 0);
        logger.debug(`[SIM] Axis ${axisIndex} zeroed`);
        return { success: true };
    }
    
    public async axisGetPosition(axisIndex: number): Promise<ServiceResponse<number>> {
        await this.simulateDelay();
        const position = this.positions.get(axisIndex) || 0;
        logger.debug(`[SIM] Axis ${axisIndex} position: ${position}`);
        return { success: true, data: position };
    }
    
    // IMotionService implementation - Group methods
    
    public async groupServo(groupIndex: number, on: boolean): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        this.servoState.set(groupIndex + 1000, on); // Use offset to distinguish from axis
        logger.debug(`[SIM] Group ${groupIndex} servo ${on ? 'enabled' : 'disabled'}`);
        return { success: true };
    }
    
    public async groupMoveToPosition(
        groupIndex: number, 
        position: number[], 
        coordType: string, 
        precision: number
    ): Promise<ServiceResponse<void>> {
        throw new Error('groupMoveToPosition not implemented in SimulationService');
        
        await this.simulateDelay();
        
        // Get current position or default from robot model
        const currentPos = this.groupPositions.get(groupIndex) || { ...this.robotModel.getDefaultPosition() };
        
        // Update based on coordinate type
        if (coordType === 'joint') {
            currentPos.jointAngles = [...position];
        } else {
            currentPos.worldPos = position.slice(0, 3) as [number, number, number];
            // Update timestamp when position changes
            currentPos.timestamp = Date.now();
        }
        
        this.groupPositions.set(groupIndex, currentPos);
        
        logger.debug(`[SIM] Group ${groupIndex} moved to position ${position} (${coordType})`);
        return { success: true };
    }
    
    public async groupMoveRelative(
        groupIndex: number, 
        distance: number[], 
        coordType: string, 
        precision: number
    ): Promise<ServiceResponse<void>> {
        throw new Error('groupMoveRelative not implemented in SimulationService');
        
        await this.simulateDelay();
        
        // Get current position or default from robot model
        const currentPos = this.groupPositions.get(groupIndex) || { ...this.robotModel.getDefaultPosition() };
        
        // Update based on coordinate type
        if (coordType === 'joint') {
            currentPos.jointAngles = currentPos.jointAngles.map((val: number, i: number) => 
                val + (distance[i] || 0)
            );
        } else {
            currentPos.worldPos = currentPos.worldPos.map((val: number, i: number) => 
                val + (distance[i] || 0)
            ) as [number, number, number];
            // Update timestamp when position changes
            currentPos.timestamp = Date.now();
        }
        
        this.groupPositions.set(groupIndex, currentPos);
        
        logger.debug(`[SIM] Group ${groupIndex} moved relatively by ${distance} (${coordType})`);
        return { success: true };
    }
    
    public async groupWaitForMotion(groupIndex: number): Promise<ServiceResponse<void>> {
        // Simulate a longer delay for motion completion
        await new Promise(resolve => setTimeout(resolve, 500));
        logger.debug(`[SIM] Group ${groupIndex} motion complete`);
        return { success: true };
    }
    
    public async groupQuickStop(groupIndex: number): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        logger.debug(`[SIM] Group ${groupIndex} quick stopped`);
        return { success: true };
    }
    
    public async groupClearAlarms(groupIndex: number): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        this.alarms.set(groupIndex + 1000, []); // Use offset to distinguish from axis
        logger.debug(`[SIM] Group ${groupIndex} alarms cleared`);
        return { success: true };
    }
    
    public async groupGetAlarms(groupIndex: number): Promise<ServiceResponse<number[]>> {
        await this.simulateDelay();
        const alarms = this.alarms.get(groupIndex + 1000) || [];
        logger.debug(`[SIM] Group ${groupIndex} alarms: ${alarms}`);
        return { success: true, data: alarms };
    }
    
    public async groupZero(groupIndex: number): Promise<ServiceResponse<void>> {
        await this.simulateDelay();
        
        // Reset to default position with zero values
        const zeroPosition: RobotPosition = {
            jointAngles: new Array(6).fill(0),
            worldPos: [0, 0, 0] as [number, number, number],
            timestamp: Date.now()
        };
        
        this.groupPositions.set(groupIndex, zeroPosition);
        
        logger.debug(`[SIM] Group ${groupIndex} zeroed`);
        return { success: true };
    }
    
    public async groupGetPosition(groupIndex: number): Promise<ServiceResponse<RobotPosition>> {
        await this.simulateDelay();
        
        // Get current position or default from robot model
        const currentPos = this.groupPositions.get(groupIndex) || { ...this.robotModel.getDefaultPosition() };
        
        // Return full robot position
        logger.debug(`[SIM] Group ${groupIndex} position requested`);
        return { 
            success: true, 
            data: {
                jointAngles: [...currentPos.jointAngles],
                worldPos: [...currentPos.worldPos] as [number, number, number],
                timestamp: currentPos.timestamp
            } 
        };
    }
    
    public async groupGetWorldPosition(groupIndex: number): Promise<ServiceResponse<number[]>> {
        await this.simulateDelay();
        
        // Get current position or default from robot model
        const currentPos = this.groupPositions.get(groupIndex) || { ...this.robotModel.getDefaultPosition() };
        
        // Return world position
        const worldPos = [...currentPos.worldPos];
        
        logger.debug(`[SIM] Group ${groupIndex} world position requested: ${worldPos}`);
        return { success: true, data: worldPos };
    }
    
    // Additional simulation methods using robot model
    
    public getNextSamplePosition(): RobotPosition | null {
        const sampleData = this.robotModel.getNextSamplePosition();
        if (!sampleData) return null;
        
        // Convert sample data to RobotPosition format if needed
        return sampleData as RobotPosition;
    }
    
    public getDefaultPosition(): RobotPosition {
        return this.robotModel.getDefaultPosition();
    }

    // ========== Export Functions ==========
}

// Export a factory function to create the singleton with robot model
export const createSimulationService = (robotModel: RobotModel) => {
    return SimulationService.getInstance(robotModel);
};

// Note: simulationService singleton requires a robot model to be initialized
// Use createSimulationService(robotModel) instead
