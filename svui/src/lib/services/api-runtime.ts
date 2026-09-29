import type { ApiConfig } from '$lib/api/types';
import { HttpApiClient } from '$lib/api/base/http-client';
import { CommandClient } from '$lib/api/commands/command-client';
import { RobotApiClient } from '$lib/api/robot-api-client';
import { ServerApi } from '$lib/api/server';
import { TrackedHttpClient } from '$lib/api/tracking/tracked-http-client';
import { TrackedCommandClient } from '$lib/api/tracking/tracked-command-client';
import { ApiStoreRequestTracker } from './api-store-tracker';
import { logger } from '$lib/utils/logger';

const DEFAULT_CONFIG: ApiConfig = {
  baseUrl: '/api',
  timeout: 5000,
};

let serverInstance: ServerApi | null = null;

function composeServer(config: ApiConfig): ServerApi {
  const transport = new HttpApiClient(config);
  const tracker = new ApiStoreRequestTracker();
  const http = new TrackedHttpClient(transport, tracker);
  const commands = new TrackedCommandClient(new CommandClient(transport), tracker);
  const controller = new RobotApiClient(http, commands);

  return new ServerApi({ http, controller });
}

/** Application composition entry point for the controller API runtime. */
export function initServer(config: ApiConfig = DEFAULT_CONFIG): ServerApi {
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

export const getServer = getServerInstance;
