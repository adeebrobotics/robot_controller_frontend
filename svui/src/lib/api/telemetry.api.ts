import type {
  ApiResponse,
  BaseResponse,
  AxisCurrPosData,
  GroupCurrPosData,
  AxisAlarmsData,
  GroupAlarmsData,
  StatusData,
  ApiError,
} from './types';
import type { RobotApi } from './robot-api-client';
import { DEFAULT_PAYLOADS } from './payloads';

/**
 * Telemetry API
 * Handles high-frequency observations, instant queries, and streaming.
 */
export class TelemetryApi {
  // Cache for instant queries with timestamps
  private instantQueryCache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_EXPIRY_MS = 5000; // 5 seconds cache expiry

  constructor(protected http: RobotApi) {}

  /**
   * Helper method for cached instant queries
   * Returns cached data if backend is busy, otherwise fetches fresh data
   */
  public async getCachedInstantQuery<T extends BaseResponse>(
    cacheKey: string,
    endpoint: string
  ): Promise<ApiResponse<T>> {
    const now = Date.now();

    try {
      // Try to get fresh data from backend
      const response = await this.http.get<T>(endpoint);

      if (response.success && response.data) {
        // Cache the successful response with timestamp
        this.instantQueryCache.set(cacheKey, {
          data: response.data,
          timestamp: now,
        });

        // Add timestamp to the response data
        const dataWithTimestamp = {
          ...response.data,
          timestamp: now,
          isStale: false,
        };

        return {
          success: true,
          data: dataWithTimestamp as T,
        };
      } else {
        // Backend returned error, try to return cached data
        return this.getCachedData<T>(cacheKey, now);
      }
    } catch (error) {
      // Backend is busy or unreachable, try to return cached data
      return this.getCachedData<T>(cacheKey, now);
    }
  }

  /**
   * Get cached data if available and not expired
   */
  private getCachedData<T extends BaseResponse>(cacheKey: string, now: number): ApiResponse<T> {
    const cached = this.instantQueryCache.get(cacheKey);

    if (cached && now - cached.timestamp < this.CACHE_EXPIRY_MS) {
      // Return cached data with stale flag
      const dataWithTimestamp = {
        ...cached.data,
        timestamp: cached.timestamp,
        isStale: true,
      };

      return {
        success: true,
        data: dataWithTimestamp as T,
      };
    }

    // No valid cache available
    return {
      success: false,
      data: undefined,
      error: {
        message: 'Backend busy and no recent cache available',
        code: '503',
      } as ApiError,
    };
  }

  // ================================
  // Instant Query Routes
  // ================================

  /**
   * Get instant status snapshot of the controller
   */
  async getStatusInst(): Promise<ApiResponse<StatusData>> {
    const cacheKey = 'controller_status';
    const endpoint = 'get_status_inst';
    return this.getCachedInstantQuery<StatusData>(cacheKey, endpoint);
  }

  /**
   * Get instant current position for an axis
   */
  async axisGetCurrPosInst(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    const cacheKey = `axis_pos_${axisIdx}`;
    const endpoint = `axis_get_curr_pos_inst/${axisIdx}`;
    return this.getCachedInstantQuery<AxisCurrPosData>(cacheKey, endpoint);
  }

  /**
   * Alias for axisGetCurrPosInst matching v1.0 snake_case specification
   */
  async axes_get_curr_pos_inst(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.axisGetCurrPosInst(axisIdx);
  }

  /**
   * Get instant current position for a group
   */
  async groupGetCurrPosInst(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    const cacheKey = `group_pos_${groupIdx}`;
    const endpoint = `group_get_curr_pos_inst/${groupIdx}`;
    return this.getCachedInstantQuery<GroupCurrPosData>(cacheKey, endpoint);
  }

  /**
   * Alias for groupGetCurrPosInst matching v1.0 snake_case specification
   */
  async group_get_curr_pos_inst(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.groupGetCurrPosInst(groupIdx);
  }

  /**
   * Get instant alarms for an axis
   */
  async axisGetAlarmsInst(axisIdx: number): Promise<ApiResponse<AxisAlarmsData>> {
    const cacheKey = `axis_alarms_${axisIdx}`;
    const endpoint = `axis_get_alarms_inst/${axisIdx}`;
    return this.getCachedInstantQuery<AxisAlarmsData>(cacheKey, endpoint);
  }

  /**
   * Get instant alarms for a group
   */
  async groupGetAlarmsInst(groupIdx: number): Promise<ApiResponse<GroupAlarmsData>> {
    const cacheKey = `group_alarms_${groupIdx}`;
    const endpoint = `group_get_alarms_inst/${groupIdx}`;
    return this.getCachedInstantQuery<GroupAlarmsData>(cacheKey, endpoint);
  }

  // ================================
  // Legacy Position Information Endpoints (POST + GET poll)
  // ================================

  async getAxisCurrentPosition(axisIdx: number): Promise<ApiResponse<AxisCurrPosData>> {
    return this.http.reqAndWait<AxisCurrPosData>('axis_get_curr_pos', {
      ...DEFAULT_PAYLOADS.axis,
      axs_idx: axisIdx,
      curr_pos: 0,
    });
  }

  async getGroupCurrentPosition(groupIdx: number): Promise<ApiResponse<GroupCurrPosData>> {
    return this.http.reqAndWait<GroupCurrPosData>('group_get_curr_pos', {
      ...DEFAULT_PAYLOADS.group,
      grp_idx: groupIdx,
      joint_pos: [],
      world_pos: [],
    });
  }

  // ================================
  // Server-Sent Events (SSE) Stream Skeleton (v1.0 Phase 5.2)
  // ================================

  /**
   * Create a telemetry stream subscription via Server-Sent Events (SSE).
   */
  createTelemetryStream(callbacks?: {
    onMessage?: (data: unknown) => void;
    onError?: (error: unknown) => void;
  }): { close: () => void } {
    const url = `${this.http.config.baseUrl}/events/telemetry`;
    if (typeof window !== 'undefined' && 'EventSource' in window) {
      const eventSource = new EventSource(url);
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          callbacks?.onMessage?.(parsed);
        } catch {
          callbacks?.onMessage?.(event.data);
        }
      };
      eventSource.onerror = (err) => {
        callbacks?.onError?.(err);
      };
      return {
        close: () => eventSource.close(),
      };
    }

    return {
      close: () => {},
    };
  }
}
