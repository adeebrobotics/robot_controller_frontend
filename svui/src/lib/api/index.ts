/**
 * SVUI API Layer
 * Exports shared HTTP client, domain-specific API clients, types, and backwards-compatible facade.
 */

export { BaseApi } from './base';
export { DEFAULT_PAYLOADS, REQ_OP_REQ_OPTS, COE_VALUE_REQ_OPTS, COE_META_REQ_OPTS, CALIB_REQ_OPTS, MOTION_REQ_OPTS } from './payloads';
export { TelemetryApi } from './telemetry.api';
export { MotionApi } from './motion.api';
export { ControlApi } from './control.api';
export { ConfigApi } from './config.api';
export { SystemApi } from './system.api';
export { WorkcellApi } from './workcell.api';
export { ServerApi, initServer, getServerInstance, getServer } from './server';
export * from './types';
