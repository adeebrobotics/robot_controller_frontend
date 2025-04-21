import type { BaseResponse } from './common';

/**
 * Base COE (CANopen over EtherCAT) data interface
 */
interface BaseCoeData extends BaseResponse {
  slv_idx: number;
  index: number;       // uint16
  sub_index: number;   // uint8
}

/**
 * COE U8 data
 */
export interface CoeU8Data extends BaseCoeData {
  val: number;         // uint8
}

/**
 * COE U16 data
 */
export interface CoeU16Data extends BaseCoeData {
  val: number;         // uint16
}

/**
 * COE U32 data
 */
export interface CoeU32Data extends BaseCoeData {
  val: number;         // uint32
}

/**
 * CIA402 operation mode data
 */
export interface Cia402OpModeData extends BaseResponse {
  slv_idx: number;
  mode: number;        // uint8
}
