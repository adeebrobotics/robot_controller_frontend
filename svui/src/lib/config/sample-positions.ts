/**
 * Sample position data for testing
 * Copied from ARC1000_model.ts getNextSamplePosition() method
 * 
 * Note: This file is kept for reference. Actual sample positions are generated
 * by ARC1000_model.ts.getNextSamplePosition() method which is used by the simulation service.
 */

export const samplePositions = [
    {
        done: true,
        grp_idx: 0,
        joint_pos: [0.0, 0.0, 0.0, 0.0],
        rslt: 0,
        world_pos: [0.0, 0.0, 711.9, 0.0]
    },
    {
        done: true,
        grp_idx: 0,
        joint_pos: [-1.674, -1.674, -1.674, 0.0],
        rslt: 0,
        world_pos: [0.0, 0.0, 700.0, 0.0]
    },
    {
        done: true,
        grp_idx: 0,
        joint_pos: [-17.18, 12.50, 33.10, 0.0],
        rslt: 0,
        world_pos: [200.0, 100.0, 750.0, 0.0]
    },
    {
        done: true,
        grp_idx: 0,
        joint_pos: [38.022, 14.69, -7.34, 90.0],
        rslt: 0,
        world_pos: [-200.0, -100.0, 800.0, 90.0]
    }
];

export function getRandomPosition() {
    return samplePositions[Math.floor(Math.random() * samplePositions.length)];
}

