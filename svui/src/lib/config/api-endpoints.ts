import { systemService } from '$lib/services/system.service';
import { networkService } from '$lib/services/network.service';
import { motionService } from '$lib/services/motion.service';
import { conveyorService } from '$lib/services/conveyor.service';
import { serverStore } from '$lib/stores/server';
import { get } from 'svelte/store';

// TODO: This needs to be refactored. The config parts should stay, but the code should move.

/**
 * API endpoints configuration for the server state panel
 * Each endpoint defines:
 * - name: Display name of the endpoint
 * - group: Category grouping for the endpoint
 * - handler: Function to call when the endpoint is executed
 * - payload: The payload that will be sent to the server (for display purposes)
 */
export const apiEndpoints = [
    {
        name: 'Connect to Server',
        group: 'System',
        handler: async () => {
            await serverStore.checkConnection();
            return {
                success: get(serverStore).isConnected,
                data: get(serverStore).softwareVersion,
                error: get(serverStore).error
            };
        },
        payload: null // No payload for this operation
    },
    {
        name: 'Get Software Version',
        group: 'System',
        handler: () => systemService.getSoftwareVersion(),
        payload: null // No payload for this operation
    },
    {
        name: 'Get Configuration',
        group: 'System',
        handler: () => systemService.getConfiguration(),
        payload: null // No payload for this operation
    },
    {
        name: 'Initialize Network',
        group: 'Network',
        handler: () => networkService.initNetwork(),
        payload: {} // Empty payload for POST request
    },
    {
        name: 'Initialize Axes',
        group: 'Network',
        handler: () => networkService.initAxes(),
        payload: {} // Empty payload for POST request
    },
    {
        name: 'Request Operational Mode',
        group: 'Network',
        handler: () => networkService.requestOperational(),
        payload: {} // Empty payload for POST request
    },
    {
        name: 'Get Slave Count',
        group: 'Network',
        handler: () => networkService.getSlaveCount(),
        payload: null // No payload for this GET request
    },
    {
        name: 'Axis Servo On (Axis 0)',
        group: 'Motion',
        handler: () => motionService.axisServo(0, true),
        payload: { axs_idx: 0 }
    },
    {
        name: 'Move Axis (Axis 0)',
        group: 'Motion',
        handler: () => motionService.axisMoveToPosition(0, 45.0, 8),
        payload: { axs_idx: 0, end_pos: 45.0, prcn: 8 }
    },
    {
        name: 'Get Axis Position (Axis 0)',
        group: 'Motion',
        handler: () => motionService.axisGetPosition(0),
        payload: { axs_idx: 0 }
    },
    {
        name: 'Group Servo On (Group 0)',
        group: 'Motion',
        handler: () => motionService.groupServo(0, true),
        payload: { grp_idx: 0 }
    },
    {
        name: 'Move Group (Group 0)',
        group: 'Motion',
        handler: () => motionService.groupMoveToPosition(0, [0, 0, 700, 0], 'world', 8),
        payload: { grp_idx: 0, end_pos: [0, 0, 700, 0], coord_type: 'world', prcn: 8 }
    },
    {
        name: 'Get Group Position (Group 0)',
        group: 'Motion',
        handler: () => motionService.groupGetPosition(0),
        payload: { grp_idx: 0 }
    },
    {
        name: 'Set Conveyor Speed (Conveyor 0)',
        group: 'Conveyor',
        handler: () => conveyorService.setSpeed(0, 100),
        payload: { cnv_idx: 0, spd: 100 }
    }
];

/**
 * Group endpoints by category
 * @returns Record of endpoints grouped by category
 */
export function getGroupedEndpoints() {
    return apiEndpoints.reduce((acc, endpoint) => {
        if (!acc[endpoint.group]) {
            acc[endpoint.group] = [];
        }
        acc[endpoint.group].push(endpoint);
        return acc;
    }, {} as Record<string, typeof apiEndpoints>);
}

// Define the type for API endpoints
export type ApiEndpoint = typeof apiEndpoints[0];
