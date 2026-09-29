import type {
  CmdRspRslt,
  AxisData,
  GroupData,
  MotnCmdData,
  ConvSpdData,
} from './types';

/**
 * Default payload objects with base response fields
 * 
 * These ensure all POST requests include required rslt and done fields
 * that the server expects for proper validation.
 */
export const DEFAULT_PAYLOADS = {
  base: { rslt: 0, done: false },
  axis: { rslt: 0, done: false, axs_idx: 0 } as AxisData,
  group: { rslt: 0, done: false, grp_idx: 0 } as GroupData,
  motion: { rslt: 0, done: false } as MotnCmdData,
  ecat: { rslt: 0, done: false } as CmdRspRslt,
  conveyor: { rslt: 0, done: false, cnv_idx: 0, cnv_spd: 0 } as ConvSpdData,
  coe: { rslt: 0, done: false, slv_idx: 0, index: 0, sub_index: 0, val: 0 },
  slaves: { rslt: 0, done: false, num_slaves: 0 },
  network: { interfaces: [] } 
} as const;

/**
 * waitTime: [ms], maxAttempts: max number of GET polls after the initial POST.
 * REQ_OP is given a longer command deadline because EtherCAT slaves may take
 * time to enter operational mode. The master API-store circuit breaker remains
 * the absolute upper bound for any period of pending server requests.
 */
export const REQ_OP_REQ_OPTS = { waitTime: 5000, maxAttempts: 20 };
export const REQ_OP_TIMEOUT_MS = REQ_OP_REQ_OPTS.waitTime * REQ_OP_REQ_OPTS.maxAttempts;
export const COE_VALUE_REQ_OPTS = { waitTime: 50, maxAttempts: 12 }; 
export const COE_META_REQ_OPTS  = { waitTime: 20, maxAttempts: 10 };
export const CALIB_REQ_OPTS  = { waitTime: 2000, maxAttempts: 10 };
export const MOTION_REQ_OPTS = { waitTime: 100, maxAttempts: 300 }; // 30s timeout for physical robot motion
