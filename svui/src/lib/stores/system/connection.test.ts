import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  server: {
    system: {
      getSoftwareVersion: vi.fn()
    }
  },
  initServer: vi.fn(),
  startStatusTracking: vi.fn(),
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  },
  uiConfig: {
    server: {
      defaultAddress: '127.0.0.1',
      defaultPort: '55000',
      connectionCheckIntervalMs: 10000
    },
    commandTimeouts: {
      defaultTimeoutMs: 5000
    }
  }
}));

vi.mock('$lib/services/api-runtime', () => ({
  getServerInstance: () => mocks.server,
  initServer: mocks.initServer
}));
vi.mock('$lib/stores/system/runtime.svelte', () => ({
  startStatusTracking: mocks.startStatusTracking
}));
vi.mock('$lib/stores/system/ui-config.svelte', () => ({ uiConfig: mocks.uiConfig }));
vi.mock('$lib/utils/logger', () => ({ logger: mocks.logger }));

import { createConnectionStore } from './connection.svelte';

describe('connection check scheduling', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.uiConfig.server.connectionCheckIntervalMs = 10000;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('retries failed connections using the configured interval', async () => {
    mocks.server.system.getSoftwareVersion
      .mockResolvedValueOnce({ success: false, error: 'Offline' })
      .mockResolvedValueOnce({ success: true, data: { version: '1.0' } });

    const connection = createConnectionStore();
    await connection.initConnection('127.0.0.1', '55000');
    await connection.startConnectionCheck();
    expect(connection.isConnected()).toBe(false);
    expect(mocks.server.system.getSoftwareVersion).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(9999);
    expect(mocks.server.system.getSoftwareVersion).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(mocks.server.system.getSoftwareVersion).toHaveBeenCalledTimes(2);
    expect(connection.isConnected()).toBe(true);

    connection.stopConnectionCheck();
  });
});
