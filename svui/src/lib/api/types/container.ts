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