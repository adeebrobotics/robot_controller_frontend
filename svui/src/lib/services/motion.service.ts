// It acts as an intermediary (service layer) between the user interface (UI) and a server that controls the engines/robots.
// The UI doesn't communicate directly with the server.
// Instead, it communicates with MotionService.
// MotionService:
// Sends commands
// Handles errors
// Returns a unified result

import { BaseService, type ServiceResponse } from './base.service';
import { getServerInstance } from './api-runtime';
import { logger } from '$lib/utils/logger';
import type { RobotPosition } from '$lib/robo_models/interfaces/robot_model';
import { fromExternalPosition } from '$lib/robo_models/interfaces/position-units';

function axisCommandError(action: string, axisIndex: number, response: { success: boolean; error?: { message?: string }; data?: { done?: boolean; rslt?: number } }): Error {
    if (!response.success) {
        return new Error(`${action} axis ${axisIndex}: ${response.error?.message ?? 'request failed'}`);
    }
    const result = response.data?.rslt;
    const resultText = typeof result === 'number' ? `rslt=0x${result.toString(16).toUpperCase().padStart(4, '0')}` : 'no result code';
    return new Error(`${action} axis ${axisIndex} rejected by controller (${resultText}, done=${String(response.data?.done)})`);
}

export class MotionService extends BaseService {
    private static instance: MotionService;

    private constructor() {
        super();
    }

    public static getInstance(): MotionService {
        if (!MotionService.instance) {
            MotionService.instance = new MotionService();
        }
        return MotionService.instance;
    }

    // Axis Control Methods
    public async axisServo(axisIndex: number, on: boolean): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = on
                    ? await server.control.axisServoOn(axisIndex)
                    : await server.control.axisServoOff(axisIndex);
                
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw axisCommandError(`Failed to ${on ? 'enable' : 'disable'} servo for`, axisIndex, response);
                }
            })
        );
    }

    public async axisMoveToPosition(
        axisIndex: number,
        position: number,
        precision: number
    ): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.axisMovePos(axisIndex, position);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to move axis ${axisIndex} to position ${position}`);
                }
            })
        );
    }

    public async axisMoveWithVelocity(
        axisIndex: number,
        velocity: number,
        precision: number
    ): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.axisMoveVel(axisIndex, velocity);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to move axis ${axisIndex} with velocity ${velocity}`);
                }
            })
        );
    }

    public async gantrySetSpindleSpeed(groupIndex: number, rpm: number): Promise<ServiceResponse<void>> {
        if (!Number.isFinite(rpm) || rpm < 0) {
            return { success: false, error: 'Spindle RPM must be a finite non-negative value' };
        }
        return this.handleResponse(this.retry(async () => {
            const response = await getServerInstance().motion.gantrySetSpindleSpeed(groupIndex, rpm);
            if (!response.success) throw new Error(response.error.message);
            if (!response.data.done || response.data.rslt !== 0) {
                throw new Error(`Failed to set spindle speed for group ${groupIndex} (controller result 0x${response.data.rslt.toString(16).toUpperCase()})`);
            }
        }));
    }

    public async axisMoveRelative(
        axisIndex: number,
        distance: number,
        precision: number
    ): Promise<ServiceResponse<void>> {
        if (typeof axisIndex !== 'number' || isNaN(axisIndex) || axisIndex < 0) {
            return {
                success: false,
                error: `Invalid axis index: ${axisIndex}`
            };
        }
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.axisMoveRel(axisIndex, distance);

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    const error = axisCommandError(`Failed to move by ${distance} on`, axisIndex, response);
                    logger.error(error.message);
                    throw error;
                }
            })
        );
    }

    public async axisMotionDone(axisIndex: number): Promise<ServiceResponse<boolean>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.axisMotionDone(axisIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to wait for axis ${axisIndex} motion completion`);
                }
                return response.data.val;
            })
        );
    }

    public async axisQuickStop(axisIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.axisQuickStop(axisIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to quick stop axis ${axisIndex}`);
                }
            })
        );
    }

    public async axisClearAlarms(axisIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.control.axisClearAlarms(axisIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to clear alarms for axis ${axisIndex}`);
                }
            })
        );
    }

    public async axisGetAlarms(axisIndex: number): Promise<ServiceResponse<number[]>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.control.axisGetAlarms(axisIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to get alarms for axis ${axisIndex}`);
                }
                return response.data.alarms;
            })
        );
    }

    public async axisZero(axisIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.control.axisZero(axisIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to zero axis ${axisIndex}`);
                }
            })
        );
    }

    public async axisGetPosition(axisIndex: number): Promise<ServiceResponse<number>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.telemetry.axisGetCurrPosInst(axisIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to get position for axis ${axisIndex}`);
                }
                return response.data.curr_pos;
            })
        );
    }

    public async axisGetSpeedPercent(axisIndex: number): Promise<ServiceResponse<number>> {
        return this.handleResponse(this.retry(async () => {
            const response = await getServerInstance().motion.axisGetSpdPrcn(axisIndex);
            if (!response.success || !response.data?.done || response.data.rslt !== 0) throw new Error(`Failed to get speed for axis ${axisIndex}`);
            return response.data.prcn;
        }));
    }

    public async axisSetSpeedPercent(axisIndex: number, percent: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(this.retry(async () => {
            const response = await getServerInstance().motion.axisSetSpdPrcn(axisIndex, percent);
            if (!response.success || !response.data?.done || response.data.rslt !== 0) throw new Error(`Failed to set speed for axis ${axisIndex}`);
        }));
    }

    // Group Control Methods
    public async groupServo(groupIndex: number, on: boolean): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = on
                    ? await server.control.groupServoOn(groupIndex)
                    : await server.control.groupServoOff(groupIndex);
                
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to ${on ? 'enable' : 'disable'} servo for group ${groupIndex}`);
                }
            })
        );
    }

    public async groupGetSpeedPercent(groupIndex: number): Promise<ServiceResponse<number>> {
        return this.handleResponse(this.retry(async () => {
            const response = await getServerInstance().motion.groupGetSpdPrcn(groupIndex);
            if (!response.success || !response.data?.done || response.data.rslt !== 0) throw new Error(`Failed to get speed for group ${groupIndex}`);
            return response.data.prcn;
        }));
    }

    public async groupSetSpeedPercent(groupIndex: number, percent: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(this.retry(async () => {
            const response = await getServerInstance().motion.groupSetSpdPrcn(groupIndex, percent);
            if (!response.success || !response.data?.done || response.data.rslt !== 0) throw new Error(`Failed to set speed for group ${groupIndex}`);
        }));
    }

    public async axisMotionDoneWait(axisIndex: number) {
        while (!(await this.axisMotionDone(axisIndex)).data) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }

    public async groupMoveToPosition(
        groupIndex: number,
        position: number[],
        coordType: string,
        precision: number
    ): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();

                const servoOnResponse = await server.control.groupServoOn(groupIndex);
                if (!servoOnResponse.success || !servoOnResponse.data || servoOnResponse.data.rslt !== 0) {
                    throw new Error(`Failed to enable servo for group ${groupIndex}`);
                }
                
                // Send the move command (awaits completion via reqAndWait)
                const moveResponse = await server.motion.groupMovePos(groupIndex, position, coordType);
                if (!moveResponse.success || !moveResponse.data || moveResponse.data.rslt !== 0) {
                    throw new Error(`Failed to move group ${groupIndex} to position ${position}`);
                }
            })
        );
    }

    public async groupMoveRelative(
        groupIndex: number,
        distance: number[],
        coordType: string,
        precision: number
    ): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.groupMoveRel(
                    groupIndex, 
                    distance, 
                    coordType
                );

                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to move group ${groupIndex} by ${distance}`);
                }
            })
        );
    }

    public async groupMotionDone(groupIndex: number): Promise<ServiceResponse<boolean>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.groupMotionDone(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to wait for group ${groupIndex} motion completion`);
                }
                return response.data.val;
            })
        );
    }

    public async groupQuickStop(groupIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.groupQuickStop(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to quick stop group ${groupIndex}`);
                }
            })
        );
    }

    public async groupClearAlarms(groupIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.control.groupClearAlarms(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to clear alarms for group ${groupIndex}`);
                }
            })
        );
    }

    public async groupGetAlarms(groupIndex: number): Promise<ServiceResponse<number[]>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.control.groupGetAlarms(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to get alarms for group ${groupIndex}`);
                }
                return response.data.alarms;
            })
        );
    }

    public async groupZero(groupIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.control.groupZero(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to zero group ${groupIndex}`);
                }
            })
        );
    }

    public async groupMotionDoneWait(groupIndex: number) {
        while (!(await this.groupMotionDone(groupIndex)).data) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }

    public async groupGetPosition(groupIndex: number): Promise<ServiceResponse<RobotPosition>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                // ✅ Use instant query for faster response (no async polling needed)
                const response = await server.telemetry.groupGetCurrPosInst(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error(`Failed to get position for group ${groupIndex}`);
                }
                // Return raw position data in standard format
                // worldPos contains model-dependent structure (e.g., [x,y,z,rz] for Adeeb-D1000Z)
                return fromExternalPosition(
                    response.data.world_pos,
                    response.data.joint_pos,
                    response.data.timestamp || Date.now()
                );
            })
        );
    }

    public async clearAlarms(): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.clearAlarms();
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to clear alarms');
                }
            })
        );
    }
    public async groupMoveHome(groupIndex: number): Promise<ServiceResponse<void>> {
        return this.handleResponse(
            this.retry(async () => {
                const server = getServerInstance();
                const response = await server.motion.groupMoveHome(groupIndex);
                if (!response.success || !response.data?.done || response.data?.rslt != 0) {
                    throw new Error('Failed to move robot to home position');
                }
            })
        );
    }
}

// Export a singleton instance
export const motionService = MotionService.getInstance();
