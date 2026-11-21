import { uiConfig } from '$lib/stores/system/ui-config.svelte';
import type { PollTimeoutConfig } from '$lib/config/ui-config.types';

/**
 * Command timeout & polling configurations.
 * waitTime: [ms] between GET polls
 * maxAttempts: max number of GET polls after initial POST
 *
 * Proxied dynamically to static UI configuration (uiConfig.commandTimeouts).
 */
function createTimeoutProxy(getOpts: () => PollTimeoutConfig): { waitTime: number; maxAttempts: number } {
  return new Proxy({} as { waitTime: number; maxAttempts: number }, {
    get(_, prop: 'waitTime' | 'maxAttempts') {
      const opts = getOpts();
      if (prop === 'waitTime') return opts.waitTimeMs;
      if (prop === 'maxAttempts') return opts.maxAttempts;
      return (opts as any)[prop];
    }
  });
}

export const REQ_OP_REQ_OPTS = createTimeoutProxy(() => uiConfig.commandTimeouts.requestOperational);
export const COE_VALUE_REQ_OPTS = createTimeoutProxy(() => uiConfig.commandTimeouts.coeValue);
export const COE_META_REQ_OPTS = createTimeoutProxy(() => uiConfig.commandTimeouts.coeMeta);
export const CALIB_REQ_OPTS = createTimeoutProxy(() => uiConfig.commandTimeouts.calibration);
export const MOTION_REQ_OPTS = createTimeoutProxy(() => uiConfig.commandTimeouts.motion);
