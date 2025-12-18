/**
 * Debug configuration for development-mode logging
 * 
 * Use DEBUG flag for conditional console logging:
 * - if (DEBUG) console.log('debug info') - Only logs in dev/test mode
 * - console.error/warn/info - Always available for standard error reporting
 * - logger.* - Reserved for UI-visible system messages only
 */

import { dev } from '$app/environment';

/**
 * Global DEBUG flag - true in development/test mode, false in production
 * Use for conditional debug logging that should not appear in production builds
 */
export const DEBUG = dev || import.meta.env.MODE === 'test';
