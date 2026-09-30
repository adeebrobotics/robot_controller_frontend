import { describe, expect, it } from 'vitest';
import { robotLoader, UnsupportedRobotTypeError } from './robot_loader';
import type { Group } from '$lib/types/controller.types';

describe('RobotLoader type-driven loading', () => {
    it('loads known Delta model Adeeb-D1000Z by group', async () => {
        const group: Group = {
            name: 'Delta Group',
            model_name: 'Adeeb-D1000Z',
            group_type: {
                Delta: {
                    base_radius: 100,
                    base_offset: 50,
                    motor_angles: [0, 120, 240],
                    upper_arm_length: 200,
                    lower_arm_length: 300,
                    platform_radius: 50,
                    platform_offset: 20
                }
            },
            axs_idx_vec: [0, 1, 2]
        } as any;

        const model = await robotLoader.loadModel(group);
        expect(model.modelId).toBe('Adeeb-D1000Z');
    });

    it('loads known Delta model ARC1000 by group', async () => {
        const group: Group = {
            name: 'ARC Group',
            model_name: 'ARC1000',
            group_type: {
                Delta: {
                    base_radius: 100,
                    base_offset: 50,
                    motor_angles: [0, 120, 240],
                    upper_arm_length: 200,
                    lower_arm_length: 300,
                    platform_radius: 50,
                    platform_offset: 20
                }
            },
            axs_idx_vec: [0, 1, 2]
        } as any;

        const model = await robotLoader.loadModel(group);
        expect(model.modelId).toBe('ARC1000');
    });

    it('loads unknown/custom Delta model by group type', async () => {
        const group: Group = {
            name: 'Custom Delta Group',
            model_name: 'CustomDelta_X1',
            group_type: {
                Delta: {
                    base_radius: 120,
                    base_offset: 60,
                    motor_angles: [0, 120, 240],
                    upper_arm_length: 220,
                    lower_arm_length: 320,
                    platform_radius: 60,
                    platform_offset: 25
                }
            },
            axs_idx_vec: [0, 1, 2]
        } as any;

        const model = await robotLoader.loadModel(group);
        expect(model.modelId).toBe('CustomDelta_X1');
    });

    it('loads unknown/custom SerialDH model by group type', async () => {
        const group: Group = {
            name: 'Custom SerialDH Group',
            model_name: 'CustomArm_7DOF',
            group_type: {
                SerialDH: {
                    theta: [0, 0, 0, 0, 0, 0],
                    alpha: [0, 0, 0, 0, 0, 0],
                    a: [0, 0, 0, 0, 0, 0],
                    d: [100, 100, 100, 100, 100, 100],
                    joint_type: [0, 0, 0, 0, 0, 0]
                }
            },
            axs_idx_vec: [0, 1, 2, 3, 4, 5]
        } as any;

        const model = await robotLoader.loadModel(group);
        expect(model.modelId).toBe('CustomArm_7DOF');
    });

    it('throws UnsupportedRobotTypeError for unsupported group types like Gantry', async () => {
        const group: Group = {
            name: 'Gantry Group',
            model_name: 'Gantry_Cartesian',
            group_type: {
                Gantry: {}
            },
            axs_idx_vec: [0, 1, 2]
        } as any;

        await expect(robotLoader.loadModel(group)).rejects.toThrow(UnsupportedRobotTypeError);
    });

    it('loads default model when given robot type string "Delta"', async () => {
        const model = await robotLoader.loadModel('Delta');
        expect(model.modelId).toBe('Adeeb-D1000Z');
    });

    it('throws UnsupportedRobotTypeError when passing a model name string without robot type', async () => {
        await expect(robotLoader.loadModel('ARC1000')).rejects.toThrow(UnsupportedRobotTypeError);
    });
});
