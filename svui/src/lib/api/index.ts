/**
 * SVUI API Layer
 * Exports unified ApiClient, domain APIs, types, and controller facade.
 */

export { ApiClient, type RobotApi } from './client';
export { RobotApiClient } from './robot-api-client';
export type { HttpRequestOptions } from './base/types';
export type { CommandOptions } from './commands/types';
export { InstantQueryCache } from './base/cache';
export {
  REQ_OP_REQ_OPTS,
  COE_VALUE_REQ_OPTS,
  COE_META_REQ_OPTS,
  CALIB_REQ_OPTS,
  MOTION_REQ_OPTS,
} from './payloads';
export { TelemetryApi } from './telemetry.api';
export { MotionApi } from './motion.api';
export { ControlApi } from './control.api';
export { ConfigApi } from './config.api';
export { SystemApi } from './system.api';
export { WorkcellApi } from './workcell.api';
export { ServerApi } from './server';
export * from './types';
