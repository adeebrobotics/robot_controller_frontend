import type { ApiConfig } from '$lib/api/types';
import { ApiClient } from '$lib/api/client';
import { ServerApi } from '$lib/api/server';
import { ApiStoreRequestTracker } from './api-store-tracker';
import { logger } from '$lib/utils/logger';
import { uiConfig } from '$lib/stores/system/ui-config.svelte';

export function getDefaultApiConfig(): ApiConfig {
  return {
    baseUrl: '/api',
    timeout: uiConfig.commandTimeouts.defaultTimeoutMs,
  };
}

let serverInstance: ServerApi | null = null;

function composeServer(config: ApiConfig): ServerApi {
  const tracker = new ApiStoreRequestTracker();
  const client = new ApiClient(config, tracker);
  return new ServerApi(client);
}

/** Application composition entry point for the controller API runtime. */
export function initServer(config: ApiConfig = getDefaultApiConfig()): ServerApi {
  logger.info('Initializing server with config:', config);
  serverInstance = composeServer(config);
  return serverInstance;
}

export function getServerInstance(): ServerApi {
  if (!serverInstance) {
    throw new Error('Server not initialized. Call initServer first.');
  }
  return serverInstance;
}
