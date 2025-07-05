import type { ServiceResponse } from './base.service';
import type { RobotPosition } from '$lib/robo_models/interfaces/robot_model';

/**
 * IMotionService defines the interface for robot motion control operations.
 * This interface is implemented by both real hardware (MotionService) and
 * simulated (SimulationService) implementations.
 */
export interface IMotionService {
    // Axis Control Methods
    axisServo(axisIndex: number, on: boolean): Promise<ServiceResponse<void>>;
    axisMoveToPosition(axisIndex: number, position: number, precision: number): Promise<ServiceResponse<void>>;
    axisMoveWithVelocity(axisIndex: number, velocity: number, precision: number): Promise<ServiceResponse<void>>;
    axisMoveRelative(axisIndex: number, distance: number, precision: number): Promise<ServiceResponse<void>>;
    axisWaitForMotion(axisIndex: number): Promise<ServiceResponse<void>>;
    axisQuickStop(axisIndex: number): Promise<ServiceResponse<void>>;
    axisClearAlarms(axisIndex: number): Promise<ServiceResponse<void>>;
    axisGetAlarms(axisIndex: number): Promise<ServiceResponse<number[]>>;
    axisZero(axisIndex: number): Promise<ServiceResponse<void>>;
    axisGetPosition(axisIndex: number): Promise<ServiceResponse<number>>;

    // Group Control Methods
    groupServo(groupIndex: number, on: boolean): Promise<ServiceResponse<void>>;
    groupMoveToPosition(
        groupIndex: number, 
        position: number[], 
        coordType: string, 
        precision: number
    ): Promise<ServiceResponse<void>>;
    groupMoveRelative(
        groupIndex: number, 
        distance: number[], 
        coordType: string, 
        precision: number
    ): Promise<ServiceResponse<void>>;
    groupWaitForMotion(groupIndex: number): Promise<ServiceResponse<void>>;
    groupQuickStop(groupIndex: number): Promise<ServiceResponse<void>>;
    groupClearAlarms(groupIndex: number): Promise<ServiceResponse<void>>;
    groupGetAlarms(groupIndex: number): Promise<ServiceResponse<number[]>>;
    groupZero(groupIndex: number): Promise<ServiceResponse<void>>;
    groupGetPosition(groupIndex: number): Promise<ServiceResponse<RobotPosition>>;
}
