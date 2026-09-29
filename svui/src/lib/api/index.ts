/**
 * SVUI API Layer
 * Exports transport, domain-specific API clients, types, and controller facade.
 */

export { HttpApiClient } from './base/http-client';
export type { HttpApi, HttpRequestOptions } from './base/types';
export { CommandClient } from './commands/command-client';
export type { CommandExecutor, CommandOptions, CommandTransport } from './commands/types';
export type { CommandEndpoint, CommandEndpoints, CommandRequest, CommandResponse } from './commands/endpoints';
export { RobotApiClient } from './robot-api-client';
export type { CommandApi, RobotApi } from './robot-api-client';
export {
  DEFAULT_PAYLOADS,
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
