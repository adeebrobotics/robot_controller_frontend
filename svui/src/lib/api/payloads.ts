import { uiConfig } from '$lib/stores/system/ui-config.svelte';
import type { PollTimeoutConfig } from '$lib/config/ui-config.types';
import type { CommandOptions } from './commands/types';

/**
 * Command timeout & polling configurations.
 * waitTime: [ms] between GET polls
 * maxAttempts: max number of GET polls after initial POST
 *
 * Read dynamically from the static UI configuration.
 */
function createTimeoutOptions(getOpts: () => PollTimeoutConfig): CommandOptions {
  return {
    get waitTime() {
      return getOpts().waitTimeMs;
    },
    get maxAttempts() {
      return getOpts().maxAttempts;
    }
  };
}

function createReadTimeoutOptions(getOpts: () => PollTimeoutConfig): CommandOptions & { timeout: number } {
  return {
    get waitTime() {
      return getOpts().waitTimeMs;
    },
    get maxAttempts() {
      return getOpts().maxAttempts;
    },
    get timeout() {
      return uiConfig.commandTimeouts.ethercatReadTimeoutMs;
    }
  };
}

export function getEthercatReadTimeoutMs(): number {
  return uiConfig.commandTimeouts.ethercatReadTimeoutMs;
}

export const REQ_OP_REQ_OPTS = createTimeoutOptions(() => uiConfig.commandTimeouts.requestOperational);
export const COE_VALUE_REQ_OPTS = createTimeoutOptions(() => uiConfig.commandTimeouts.coeValue);
export const COE_READ_REQ_OPTS = createReadTimeoutOptions(() => uiConfig.commandTimeouts.coeValue);
export const COE_META_REQ_OPTS = createReadTimeoutOptions(() => uiConfig.commandTimeouts.coeMeta);
export const CALIB_REQ_OPTS = createTimeoutOptions(() => uiConfig.commandTimeouts.calibration);
export const MOTION_REQ_OPTS = createTimeoutOptions(() => uiConfig.commandTimeouts.motion);
