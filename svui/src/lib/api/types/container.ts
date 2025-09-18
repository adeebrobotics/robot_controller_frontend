import type { BaseResponse } from './common';
import type { GroupData } from './group';

/**
 * Group container intercept data
 */
export interface GroupContInterceptData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
}

/**
 * Group container operation data
 */
export interface GroupContData extends GroupData {
  cnt_idx: number;
}

/**
 * Container data
 */
export interface ContData extends BaseResponse {
  cnt_idx: number;
}

/**
 * Container part data
 */
export interface ContPartData extends ContData {
  prt_idx: number;
}

/**
 * Container boolean data
 */
export interface ContBoolData extends ContData {
  val: boolean;
}

/**
 * Container part boolean data
 */
export interface ContPartBoolData extends ContPartData {
  val: boolean;
}

/**
 * Group container pickup with indexing data
 */
export interface GroupContPickupIdxData extends GroupData {
  cnt_idx: number;
  prt_idx: number;
  drop_rz: number;
  i_idx: number;
  j_idx: number;
  k_idx: number;
} 