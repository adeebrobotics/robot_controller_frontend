/**
 * Sample position data for testing
 * Copied from ARC1000_model.ts getNextSamplePosition() method
 */

export const samplePositions = [
    {
        done: true,
        grp_idx: 0,
        joint_pos: [0.0, 0.0, 0.0, 0.0],
        rslt: 0,
        world_pos: [0.0, 0.0, 0.7119, 0.0]
    },
    {
        done: true,
        grp_idx: 0,
        joint_pos: [-1.674, -1.674, -1.674, 0.0],
        rslt: 0,
        world_pos: [0.0, 0.0, 0.7000, 0.0]
    },
    {
        done: true,
        grp_idx: 0,
        joint_pos: [-17.18, 12.50, 33.10, 0.0],
        rslt: 0,
        world_pos: [0.2000, 0.1000, 0.7500, 0.0]
    },
    {
        done: true,
        grp_idx: 0,
        joint_pos: [38.022, 14.69, -7.34, 90.0],
        rslt: 0,
        world_pos: [-0.2000, -0.1000, 0.8000, 90.0]
    }
];

export function getRandomPosition() {
    return samplePositions[Math.floor(Math.random() * samplePositions.length)];
}
