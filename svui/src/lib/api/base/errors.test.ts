import { describe, expect, it } from 'vitest';
import type { AxiosError } from 'axios';
import { normalizeApiError } from './errors';

describe('normalizeApiError', () => {
  it('uses an API-provided message and preserves response details', () => {
    const error = {
      isAxiosError: true,
      message: 'Request failed with status code 404',
      response: {
        status: 404,
        statusText: 'Not Found',
        data: { message: 'Axis does not exist' },
      },
    } as unknown as AxiosError;

    expect(normalizeApiError(error)).toEqual({
      code: '404',
      message: 'Axis does not exist',
      details: { message: 'Axis does not exist' },
    });
  });

  it('normalizes network, cancellation, and non-Error failures', () => {
    const networkError = {
      isAxiosError: true,
      message: 'Network Error',
      request: {},
    } as unknown as AxiosError;
    const cancelledError = {
      isAxiosError: true,
      name: 'CanceledError',
      code: 'ERR_CANCELED',
      message: 'canceled',
    } as unknown as AxiosError;

    expect(normalizeApiError(networkError)).toEqual({
      code: 'NETWORK_ERROR',
      message: 'Network Error',
    });
    expect(normalizeApiError(cancelledError)).toEqual({
      code: 'CANCELLED',
      message: 'Request was cancelled',
    });
    expect(normalizeApiError('bad request')).toEqual({
      code: 'UNKNOWN_ERROR',
      message: 'bad request',
      details: 'bad request',
    });
  });
});
