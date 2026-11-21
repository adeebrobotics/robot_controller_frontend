import { isAxiosError } from 'axios';
import type { ApiError } from '../types';

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    !isAxiosError(value) &&
    !(value instanceof Error) &&
    'code' in value &&
    typeof value.code === 'string' &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function normalizeApiError(error: unknown): ApiError {
  if (isAxiosError(error)) {
    if (error.code === 'ERR_CANCELED' || error.name === 'CanceledError') {
      return { code: 'CANCELLED', message: 'Request was cancelled' };
    }

    if (error.response) {
      const responseData: unknown = error.response.data;
      const responseMessage =
        responseData &&
        typeof responseData === 'object' &&
        'message' in responseData &&
        typeof responseData.message === 'string'
          ? responseData.message
          : undefined;

      return {
        code: String(error.response.status),
        message:
          responseMessage ||
          error.response.statusText ||
          error.message ||
          `HTTP error ${error.response.status}`,
        details: responseData,
      };
    }

    if (error.request) {
      return {
        code: 'NETWORK_ERROR',
        message: error.message || 'Network error occurred',
      };
    }

    return {
      code: 'REQUEST_ERROR',
      message: error.message || 'Request setup error',
    };
  }

  if (isApiError(error)) return error;

  if (error instanceof Error) {
    return { code: 'REQUEST_ERROR', message: error.message };
  }

  return { code: 'UNKNOWN_ERROR', message: String(error), details: error };
}
