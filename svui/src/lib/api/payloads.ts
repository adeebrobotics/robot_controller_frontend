/**
 * Command timeout & polling configurations.
 * waitTime: [ms] between GET polls
 * maxAttempts: max number of GET polls after initial POST
 */
export const REQ_OP_REQ_OPTS = { waitTime: 5000, maxAttempts: 20 };
export const COE_VALUE_REQ_OPTS = { waitTime: 50, maxAttempts: 12 };
export const COE_META_REQ_OPTS = { waitTime: 20, maxAttempts: 10 };
export const CALIB_REQ_OPTS = { waitTime: 2000, maxAttempts: 10 };
export const MOTION_REQ_OPTS = { waitTime: 100, maxAttempts: 300 }; // 30s timeout for physical robot motion
