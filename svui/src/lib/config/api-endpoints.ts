import { systemService } from '$lib/services/system.service';
import { motionService } from '$lib/services/motion.service';
import { conveyorService } from '$lib/services/conveyor.service';
import { containerService } from '$lib/services/container.service';
import { connection } from '$lib/stores/system/index.svelte';
 import { controllerStore as controller } from '$lib/stores/controller/index.svelte';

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
        name: 'Reset Controller Server',
        group: 'Controller',
        handler: async () => {
                await systemService.resetController();
                await connection.checkConnection(); // this will ensure the controller reset has completed
                await controller.loadFromServer();  // reload the config
                await systemService.initNetwork();
                await systemService.requestOperational();
                let response = await systemService.initAxes();

            return {
                success: response.success,
                data: response.data,
                error: response.error
            };
        },
        payload: null // No payload for this operation
    },
    {
        name: 'Connect to Server',
        group: 'System',
        handler: async () => {
            await connection.checkConnection();
            return {
                success: connection.isConnected,
                data: connection.softwareVersion,
                error: connection.connectionError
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
        handler: async () => {
            try {
                await controller.loadFromServer();
                return {
                    success: true,
                    data: controller.configuration,
                    error: null
                };
            } catch (error) {
                return {
                    success: false,
                    data: null,
                    error: error instanceof Error ? error.message : String(error)
                };
            }
        },
        payload: null // No payload for this operation
    },
    {
        name: 'Initialize Network',
        group: 'Network',
        handler: () => systemService.initNetwork(),
        payload: {} // Empty payload for POST request
    },
    {
        name: 'Initialize Axes',
        group: 'Network',
        handler: () => systemService.initAxes(),
        payload: {} // Empty payload for POST request
    },
    {
        name: 'Request PreOperational Mode',
        group: 'Network',
        handler: () => systemService.requestPreOperational(),
        payload: {} // Empty payload for POST request
    },
    {
        name: 'Request Operational Mode',
        group: 'Network',
        handler: () => systemService.requestOperational(),
        payload: {} // Empty payload for POST request
    },       
    // {
    //     name: 'Get network interfaces',
    //     group: 'Network',
    //     handler: () => systemService.getInterfaceList(),
    //     payload: null // No payload for this GET request
    // },
    // {
    //     name: 'Get Slave Count',
    //     group: 'Network',
    //     handler: () => systemService.getSlaveCount(),
    //     payload: null // No payload for this GET request
    // },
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
        handler: () => motionService.groupMoveToPosition(0, [0, 0, 700, 0], 'World', 8),
        payload: { grp_idx: 0, end_pos: [0, 0, 700, 0], coord_type: 'World', prcn: 8 }
    },
    {
        name: 'Get Group Position (Group 0)',
        group: 'Motion',
        handler: () => motionService.groupGetPosition(0),
        payload: { grp_idx: 0 }
    },
    // this isn't very usefull unless the user can modify the speed value
    // {
    //     name: 'Set Conveyor Speed (Conveyor 0)',
    //     group: 'Conveyor',
    //     handler: () => conveyorService.setSpeed(0, 100),
    //     payload: { cnv_idx: 0, spd: 100 }
    // },
    {
        name: 'Conveyor Calibrate Pos (Conveyor 0, Camera 0)',
        group: 'Conveyor',
        handler: () => conveyorService.calibratePos(0, 0),
        payload: { cnv_idx: 0, cam_idx: 0 }
    },
    {
        name: 'Conveyor Camera Calibrate Pos (Group0, Conveyor 0, Camera 0)',
        group: 'Conveyor',
        handler: () => conveyorService.convCamCalibratePos(0, 0, 0),
        payload: { grp_idx: 0, cnv_idx: 0, cam_idx: 0 }
    },
    {
        name: 'Container Calibrate Pos (Container 0, Camera 0)',
        group: 'Container',
        handler: () => containerService.calibratePos(0, 0),
        payload: { cnt_idx: 0, cam_idx: 0 }
    },
    {
        name: 'Container Camera Calibrate Pos (Group0, Container 0, Camera 0)',
        group: 'Container',
        handler: () => containerService.contCamCalibratePos(0, 0, 0),
        payload: { grp_idx: 0, cnt_idx: 0, cam_idx: 0 }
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
